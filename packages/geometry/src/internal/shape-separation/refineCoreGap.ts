import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";
import { projectTriangleGrid } from "../triangle-geometry/projectTriangleGrid";
import { projectTriangleProducts } from "../triangle-geometry/projectTriangleProducts";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";
import { nearestSupportPlane } from "./nearestSupportPlane";
import { prepareGridSupport } from "./prepareGridSupport";
import { roundSeparationCoordinate } from "./roundSeparationCoordinate";
import { sharedGridWitness } from "./sharedGridWitness";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

type Point = readonly [bigint, bigint, bigint];
const ZERO = new Float64Array(3);

/**
 * Resolve a convex contact or cutoff obscured by frame arithmetic.
 *
 * Use the original offsets and poses for both supports. The exterior
 * search projects the origin onto simplices of B - A, just as searchCores
 * does, but compares rational projections without rounding. For intersecting
 * cores {@link nearestSupportPlane} grows a polytope towards the nearest side
 * from the same supports, so neither search lists faces or pairs edges.
 */
export function refineCoreGap(
  a: ISeparationCore,
  first: Float64Array,
  atA: number,
  b: ISeparationCore,
  second: Float64Array,
  atB: number,
  witnesses: boolean = false,
): ISphereSeparationGrid {
  const one = placed(a, first, atA), two = placed(b, second, atB);
  const scale = Math.min(one.scale, two.scale);
  const left = vertices(one, a.count), right = vertices(two, b.count);
  const radiusA = one.grid[1]! << BigInt(one.scale - scale);
  const radiusB = two.grid[1]! << BigInt(two.scale - scale);
  const radius = radiusA + radiusB;
  const highest = prepareGridSupport(left), lowest = prepareGridSupport(right);
  let point: Point = support([1n, 0n, 0n]);
  let simplex: Point[] = [point];
  let divisor = 1n;
  // dot(point, point) = residual * divisor. Cancel the positive divisor
  // in comparisons and restore it only for the final squared numerator.
  let residual = dot(point, point);
  while (residual !== 0n) {
    const low = lowest(negate(point)), high = highest(point);
    const next = subtract(low, high);
    // A supporting plane through the projection proves optimality.
    const height = dot(next, point);
    if (height >= residual)
      return gap(residual * divisor, divisor, false, point, false, high, low);
    // A face can leave a single vertex scaled by its Gram determinant.
    // Only an unscaled vertex shares the products of the support test.
    if (simplex.length === 1 && divisor === 1n) {
      const square = dot(next, next);
      const previousWeight = square - height;
      if (previousWeight <= 0n) {
        // The new endpoint wins even on a tie with the edge projection.
        simplex = [next];
        point = next;
        residual = square;
      } else {
        // Both weights are positive. Their sum is the squared edge
        // length, preserving the triangle projection's exact divisor.
        const nextWeight = residual - height;
        divisor = previousWeight + nextWeight;
        residual = square * divisor - previousWeight * previousWeight;
        simplex = [next, point];
        point = [
          nextWeight * next[0] + previousWeight * point[0],
          nextWeight * next[1] + previousWeight * point[1],
          nextWeight * next[2] + previousWeight * point[2],
        ];
      }
      continue;
    }
    let closest = residual;
    let denominator = divisor;
    let projected = point;
    let kept = simplex;
    // Every closer boundary feature includes the new support. The three
    // faces share the query and each edge occurs twice. Preserve pair
    // order because equal projections can have different divisors.
    const u = subtract(simplex[0]!, next);
    if (simplex.length === 3) {
      const v = subtract(simplex[1]!, next), w = subtract(simplex[2]!, next);
      const pp = dot(next, next);
      const pu = -dot(next, u), pv = -dot(next, v), pw = -dot(next, w);
      const uu = dot(u, u), vv = dot(v, v), ww = dot(w, w);
      consider(0, 1, u, v, projectTriangleProducts(pp, pu, pv, uu, dot(u, v), vv));
      consider(0, 2, u, w, projectTriangleProducts(pp, pu, pw, uu, dot(u, w), ww));
      consider(1, 2, v, w, projectTriangleProducts(pp, pv, pw, vv, dot(v, w), ww));
    } else {
      const j = simplex.length - 1;
      const v = subtract(simplex[j]!, next);
      consider(0, j, u, v, projectTriangleGrid([-next[0], -next[1], -next[2], ...u, ...v, 1n]));
    }

    function consider(i: number, j: number, firstEdge: Point, secondEdge: Point, q: IExactTriangleWitness): void {
      if (q.residual * denominator >= closest * q.divisor) return;
      denominator = q.divisor;
      closest = q.residual;
      projected = [component(0), component(1), component(2)];
      kept = [];
      if (q.s + q.t < denominator) kept.push(next);
      if (q.s > 0n) kept.push(simplex[i]!);
      if (q.t > 0n) kept.push(simplex[j]!);

      function component(k: number): bigint {
        return next[k]! * denominator + firstEdge[k]! * q.s + secondEdge[k]! * q.t;
      }
    }
    // With the origin inside a tetrahedron none of its boundary
    // triangles need improve the previous projection.
    if (kept === simplex) break;
    simplex = kept;
    point = projected;
    divisor = denominator;
    residual = closest;
  }

  // Two intersecting segments need only part by their radii.
  if (a.count <= 2 && b.count <= 2) return flat(false);
  const plane = nearestSupportPlane((axis) => support(negate(axis)));
  // Cores in one common plane part across it without moving.
  if (!plane) return flat(true);
  const { normal, height } = plane;
  const norm = dot(normal, normal);
  // Two opposite planes at one depth leave the direction open.
  const opposite = -dot(support(normal), normal);
  return gap(height * height * norm, norm, true,
    opposite === height && !witnesses ? undefined : negate(normal), opposite === height);

  // Intersecting lower-dimensional cores share a supporting plane. Any
  // perpendicular to both affine spans separates them by their radii.
  function flat(interior: boolean): ISphereSeparationGrid {
    if (!witnesses) return gap(0n, 1n, interior);
    let edge: Point | undefined;
    for (const points of [left, right]) {
      for (let i = 1; i < points.length; ++i) {
        const v = subtract(points[i]!, points[0]!);
        if (!v.some((x) => x !== 0n)) continue;
        if (!edge) edge = v;
        else {
          const n: Point = [
            edge[1] * v[2] - edge[2] * v[1],
            edge[2] * v[0] - edge[0] * v[2],
            edge[0] * v[1] - edge[1] * v[0],
          ];
          if (n.some((x) => x !== 0n)) return gap(0n, 1n, interior, n, true);
        }
      }
    }
    return gap(0n, 1n, interior,
      edge && (edge[0] || edge[1]) ? [edge[1], -edge[0], 0n] : [1n, 0n, 0n], true);
  }

  function placed(core: ISeparationCore, frame: Float64Array, at: number): ISphereSeparationGrid {
    const offsets = core.source ?? core.corners ?? core.local?.vertices ?? core.offsets;
    return sphereSeparationGrid(
      frame, at, frame, at, ZERO, 0, ZERO, 0, core.radius, 0, false,
      offsets ? core.origin ?? core.centre : undefined, undefined,
      offsets ?? core.vertices, core.translationError, undefined, core.turns,
    );
  }

  function vertices(data: ISphereSeparationGrid, count: number): Point[] {
    const shift = BigInt(data.scale - scale);
    const result: Point[] = [];
    const g = data.grid;
    for (let i = g.length - 3 * count; i < g.length; i += 3)
      result.push([g[i]! << shift, g[i + 1]! << shift, g[i + 2]! << shift]);
    return result;
  }

  function support(axis: Point): Point {
    return subtract(lowest(negate(axis)), highest(axis));
  }

  function gap(
    squared: bigint, denominator: bigint, interior: boolean, axis?: Point,
    tied: boolean = false, high?: Point, low?: Point,
  ): ISphereSeparationGrid {
    if (witnesses && axis) {
      // The extrema give the plane heights. Tied features still need clipping.
      const contact = sharedGridWitness(
        left, right, axis, dot(high ?? highest(axis), axis), dot(low ?? lowest(negate(axis)), axis),
      );
      if (contact) {
        let x = denominator, y = contact.divisor;
        while (y) [x, y] = [y, x % y];
        const factor = contact.divisor / x;
        const multiplier = denominator / x;
        const common = denominator * factor;
        return {
          grid: [
            0n, radiusA * common, radiusB * common,
            ...contact.first.map((v) => v * multiplier),
            ...contact.second.map((v) => v * multiplier),
          ],
          squared: squared * factor * factor,
          radius: radius * common,
          scale, denominator: common, interior, direction: axis,
          several: tied || contact.several,
        };
      }
    }
    // A coordinate normal fixes the corresponding coordinate of every
    // clipped witness. Its midpoint and endpoints can straddle a rounding
    // boundary even when the gap itself rounds to an exact power of two.
    const k = axis?.findIndex((v) => v !== 0n) ?? -1;
    const axial = axis && k >= 0 && axis.every((v, i) => i === k || v === 0n)
      ? supports(axis, k, high ?? highest(axis), low ?? lowest(negate(axis))) : undefined;
    return { grid: [], squared, denominator, radius: radius * denominator, scale, interior,
      ...(axial && { axial }),
      ...(axis && { direction: [...axis] }) };
  }

  function supports(axis: Point, k: number, high: Point, low: Point): NonNullable<ISphereSeparationGrid["axial"]> {
    const sign = axis[k]! < 0n ? -1n : 1n;
    const start = high[k]! + radiusA * sign;
    const end = low[k]! - radiusB * sign;
    return {
      axis: k === 0 ? "x" : k === 1 ? "y" : "z",
      first: roundSeparationCoordinate(start, scale), second: roundSeparationCoordinate(end, scale), middle: roundSeparationCoordinate(start + end, scale - 1),
    };
  }
}


function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Point, b: Point): bigint {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function negate([x, y, z]: Point): Point {
  return [-x, -y, -z];
}
