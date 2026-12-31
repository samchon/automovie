import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import type { INearestSurfaceLimits } from "../mesh-nearest/INearestSurfaceLimits";
import type { INearestSurfacePoint } from "../mesh-nearest/INearestSurfacePoint";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import type { IExactTriangleWitness } from "../triangle-geometry/IExactTriangleWitness";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import { writeTriangleProjection } from "../triangle-geometry/writeTriangleProjection";
import { needsExactSurfaceWeights } from "./needsExactSurfaceWeights";
import { surfaceBoxDistance } from "./surfaceBoxDistance";
import { surfaceProjectionError } from "./surfaceProjectionError";
import { withinSurfaceRadius } from "./withinSurfaceRadius";
import { writeSurfaceWeights } from "./writeSurfaceWeights";

/**
 * Prepare the search for the point of a surface nearest to any point, in the tree of its
 * triangles.
 *
 * The tree is read at each search, so the search stays good when `poseRayHierarchy` moves
 * the surface. Any set of triangles serves, for no sign is read: it may be open, in pieces
 * or part of a larger mesh. With `facing`, a triangle without area shows no side and is
 * passed over.
 *
 * @returns The nearest point, or null where no triangle meets the limits.
 */
export function prepareNearestSurfaceSearch(
  { box, leftChild, rightChild, first, span, order, corner }: IRayHierarchy,
): (
  point: ArrayLike<number>,
  limits?: INearestSurfaceLimits,
) => INearestSurfacePoint | null {
  const weights: Float64Array = new Float64Array(3);
  // An exact contender and the current winner can coexist. The retained
  // grid also supplies the world coordinates after the final comparison.
  const values: number[] = [];
  let trial: bigint[] = [];
  let retained: bigint[] = [];
  let previous: number = -1;
  let openNodes: Int32Array = new Int32Array(64);
  let openDists: Float64Array = new Float64Array(64);

  function open(at: number, node: number, distance: number): void {
    if (at === openNodes.length) {
      const nodes: Int32Array = new Int32Array(2 * at);
      nodes.set(openNodes);
      openNodes = nodes;
      const distances: Float64Array = new Float64Array(2 * at);
      distances.set(openDists);
      openDists = distances;
    }
    openNodes[at] = node;
    openDists[at] = distance;
  }

  return (
    point: ArrayLike<number>,
    limits?: INearestSurfaceLimits,
  ): INearestSurfacePoint | null => {
    // Snapshot all external ArrayLike reads before touching closure-owned scratch.
    const x: number = point[0]!;
    const y: number = point[1]!;
    const z: number = point[2]!;
    const within: number = limits?.within ?? Infinity;
    const enough: number = limits?.enough ?? -1;
    const target: number = enough * enough;
    const enoughRounding: number = Number.EPSILON * target + Number.MIN_VALUE;
    const enoughSquared: number = enough < 0 ? -1 : target === Infinity
      ? Number.MAX_VALUE
      : target - enoughRounding;
    const facing: INearestSurfaceLimits["facing"] = limits?.facing;
    const hasFacing: boolean = facing !== undefined;
    const fnx: number = hasFacing ? facing!.normal[0]! : 0;
    const fny: number = hasFacing ? facing!.normal[1]! : 0;
    const fnz: number = hasFacing ? facing!.normal[2]! : 0;
    const fcos: number = hasFacing ? facing!.cosine : 0;

    if (order.length === 0 || within < 0) return null;
    const limit: number = within * within;
    const rounding: number = Number.EPSILON * limit + Number.MIN_VALUE;
    let least: number = limit + rounding;
    let lower: number = limit === Infinity ? Number.MAX_VALUE : limit - rounding;
    let distanceSquared: number = Infinity;
    let squaredError: number = Infinity;
    let winner: IExactTriangleWitness | undefined;
    let exactOutput: boolean = false;
    let boundary: boolean = false;
    const rootDist: number = surfaceBoxDistance(box, 0, x, y, z);
    if (rootDist > least) return null;

    let bestTriangle: number = -1;
    let bestAt: number = 0;
    let bestA: number = 0;
    let bestB: number = 0;
    let bestC: number = 0;

    // A previous witness is only a candidate. Remeasure it with the
    // current point and limits, then visit every box that can tie it.
    const seed: number = enough >= 0 ? -1 : previous;
    if (seed >= 0) consider(seed);

    function consider(k: number): void {
      const at: number = 9 * k;
      const ax: number = corner[at]!;
      const ay: number = corner[at + 1]!;
      const az: number = corner[at + 2]!;
      const bx: number = corner[at + 3]!;
      const by: number = corner[at + 4]!;
      const bz: number = corner[at + 5]!;
      const cx: number = corner[at + 6]!;
      const cy: number = corner[at + 7]!;
      const cz: number = corner[at + 8]!;
      const ux: number = bx - ax, uy: number = by - ay, uz: number = bz - az;
      const vx: number = cx - ax, vy: number = cy - ay, vz: number = cz - az;
      if (hasFacing) {
        const size: number = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz)) *
          Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
        // Leave room for two products per cross component, three in
        // the dot and the norm. An overflowing edge also goes to the grid.
        if (size <= Number.MAX_VALUE / 16) {
          const nx: number = uy * vz - uz * vy;
          const ny: number = uz * vx - ux * vz;
          const nz: number = ux * vy - uy * vx;
          const margin: number = nx * fnx + ny * fny + nz * fnz -
            fcos * hypotBinary64(nx, ny, nz);
          // Each component costs two edge differences, two products
          // and a subtraction. Allow eight eps per component on each
          // side, then sixteen for the dot, norm and final difference.
          const error: number = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
          if (margin < -error) return;
          if (margin <= error && !facesExactly(corner, at, fnx, fny, fnz, fcos, values, trial))
            return;
        } else if (!facesExactly(corner, at, fnx, fny, fnz, fcos, values, trial)) return;
      }
      const squared: number = closestPointOnTriangle(
        x,
        y,
        z,
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        cx,
        cy,
        cz,
        weights,
      );
      const tri: number = order[k]!;
      const error: number = surfaceProjectionError(
        x - ax, y - ay, z - az, ux, uy, uz, vx, vy, vz, weights,
      );
      if (squared - error > least) return;
      if (squared + error < lower && squared > error) {
        winner = undefined;
        least = squared + error;
        lower = squared - error;
      } else {
        // Keep the exact rational square for a closed radius, a tie or
        // a residual too small or large to square in binary64.
        const candidate = exactTriangleWitness(corner, at, at + 3, at + 6, x, y, z, values, trial);
        if (bestTriangle === -1) {
          if (within !== Infinity && !withinSurfaceRadius(candidate, within)) return;
        } else {
          const prior = winner ?? exactTriangleWitness(
            corner, bestAt, bestAt + 3, bestAt + 6, x, y, z, values, retained,
          );
          const left: bigint = candidate.residual * prior.denominator;
          const right: bigint = prior.residual * candidate.denominator;
          if (left > right || (left === right && tri > bestTriangle)) return;
        }
        const spare: bigint[] = retained;
        retained = trial;
        trial = spare;
        winner = candidate;
        const square = { numerator: candidate.residual, denominator: candidate.denominator };
        least = roundMotionKeyFraction(square, 1);
        lower = roundMotionKeyFraction(square, -1);
      }
      // Visiting a near tie can require exact ordering. Choose the output
      // precision from the winning face alone so a seed or a refit cannot
      // change the last bit merely by changing the visitation order.
      exactOutput = needsExactSurfaceWeights(squared, error, weights[0]!, weights[1]!, weights[2]!);
      // A distance that rounding cannot tell from a limit is measured exactly.
      boundary =
        (within !== Infinity && Math.abs(squared - limit) <= error + rounding) ||
        (enough >= 0 && Math.abs(squared - target) <= error + enoughRounding);
      distanceSquared = squared;
      squaredError = error;
      bestTriangle = tri;
      bestAt = at;
      bestA = weights[0]!;
      bestB = weights[1]!;
      bestC = weights[2]!;
    }

    let top: number = 0;
    open(top++, 0, rootDist);
    while (top > 0) {
      if (bestTriangle !== -1 && least <= enoughSquared) break;
      --top;
      if (openDists[top]! > least) continue;
      const node: number = openNodes[top]!;
      const left: number = leftChild[node]!;
      if (left >= 0) {
        const right: number = rightChild[node]!;
        const leftDist: number = surfaceBoxDistance(box, left, x, y, z);
        const rightDist: number = surfaceBoxDistance(box, right, x, y, z);
        // The nearer child is looked at first, so it narrows the search.
        if (leftDist <= rightDist) {
          if (rightDist <= least) open(top++, right, rightDist);
          if (leftDist <= least) open(top++, left, leftDist);
        } else {
          if (leftDist <= least) open(top++, left, leftDist);
          if (rightDist <= least) open(top++, right, rightDist);
        }
        continue;
      }
      const start: number = first[node]!;
      const end: number = start + span[node]!;
      for (let k: number = start; k < end; ++k) if (k !== seed) consider(k);
    }
    previous = bestTriangle === -1 ? -1 : bestAt / 9;
    if (bestTriangle === -1) return null;
    const projected: [number, number, number] = [0, 0, 0];
    let project: boolean = exactOutput;
    if (!project)
      for (let k: number = 0; k < 3; ++k) {
        const a: number = bestA * corner[bestAt + k]!;
        const b: number = bestB * corner[bestAt + k + 3]!;
        const c: number = bestC * corner[bestAt + k + 6]!;
        const sum: number = a + b + c;
        // Bound three products and two sums. Recover a cancelling or
        // overflowing coordinate from the unrounded affine numerator.
        const scale: number = Math.abs(a) + Math.abs(b) + Math.abs(c);
        if (scale === Infinity || (scale > 0 && Math.abs(sum) <= 8 * Number.EPSILON * scale)) {
          project = true;
          break;
        }
        projected[k] = sum;
      }
    let distance: number;
    let error: number;
    if (project || boundary) {
      const exact: IExactTriangleWitness = winner ?? exactTriangleWitness(
        corner, bestAt, bestAt + 3, bestAt + 6, x, y, z, values, retained,
      );
      if (exactOutput) {
        writeSurfaceWeights(exact, weights);
        bestA = weights[0]!;
        bestB = weights[1]!;
        bestC = weights[2]!;
      }
      distance = writeTriangleProjection(exact, retained, project ? projected : undefined);
      // Rounded to nearest, it is off by at most half a unit in the last place.
      const representable: boolean =
        withinSurfaceRadius(exact, distance) && !withinSurfaceRadius(exact, distance, false);
      error = representable ? 0 : Math.max(Number.MIN_VALUE, Number.EPSILON * distance);
    } else {
      distance = Math.sqrt(distanceSquared);
      // Roots differ by the difference of the squares over the sum of the roots, so by at most
      // e / distance. The square root adds eps / 2 of the distance. The squared residual exceeds
      // its error e here, so rounding this bound costs less than the other 3.5 eps.
      error = squaredError / distance + 4 * Number.EPSILON * distance;
    }
    // The point found is no farther than `enough`, so the sum must not exceed it either. The
    // difference is exact up to twice the distance. Beyond that, the distance itself bounds the
    // error above, because the error of the square stays below the square.
    if (least <= enoughSquared) error = Math.min(error, distance, enough - distance);
    return {
      triangle: bestTriangle,
      weights: [bestA, bestB, bestC],
      point: projected,
      distance,
      error,
    };
  };
}

/**
 * Compare dot(cross, normal) with cosine times the length of the cross.
 * The two grids cancel independently. Check signs before squaring.
 */
function facesExactly(
  corner: Float64Array,
  at: number,
  x: number,
  y: number,
  z: number,
  cosine: number,
  values: number[],
  grid: bigint[],
): boolean {
  values.length = 9;
  for (let k: number = 0; k < 9; ++k) values[k] = corner[at + k]!;
  const p: bigint[] = finiteBinary64Grid(values, grid);
  const ux: bigint = p[3]! - p[0]!, uy: bigint = p[4]! - p[1]!, uz: bigint = p[5]! - p[2]!;
  const vx: bigint = p[6]! - p[0]!, vy: bigint = p[7]! - p[1]!, vz: bigint = p[8]! - p[2]!;
  const nx: bigint = uy * vz - uz * vy;
  const ny: bigint = uz * vx - ux * vz;
  const nz: bigint = ux * vy - uy * vx;
  const square: bigint = nx * nx + ny * ny + nz * nz;
  if (square === 0n) return false;
  values.length = 4;
  values[0] = x;
  values[1] = y;
  values[2] = z;
  values[3] = cosine;
  const f: bigint[] = finiteBinary64Grid(values, grid);
  const dot: bigint = nx * f[0]! + ny * f[1]! + nz * f[2]!;
  const limit: bigint = f[3]!;
  if (dot < 0n) return limit < 0n && dot * dot <= limit * limit * square;
  return limit <= 0n || dot * dot >= limit * limit * square;
}
