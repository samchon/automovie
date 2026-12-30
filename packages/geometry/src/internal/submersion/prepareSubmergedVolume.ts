import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import { cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { sectionMoments } from "./sectionMoments";

type ISubmergible = AutoMovieGeometryPhysics.ISubmergedVolume;

/**
 * Prepare a solid for the volume that lies below a plane, or give `null` for one that has
 * no inside.
 *
 * A ball and a box each have exact closed forms. Every other solid is cut into tetrahedra from
 * its lowest corner using precomputed face-plane constants, and the part of each below the plane
 * is added with its sign, so a surface that is not convex counts right. A cylinder and a capsule
 * each lie between two such solids of flat faces, and the answer between theirs.
 */
export function prepareSubmergedVolume(solid: IAutoMovieRigSolid): ISubmergible | null {
  switch (solid.kind) {
    case "sphere": {
      const { radius } = solid;
      return {
        arm: radius,
        below: (height, x, y, z, gradient) => {
          if (gradient) {
            clear(gradient);
            if (Math.abs(height) < radius) {
              const area: number = Math.PI * (radius - height) * (radius + height);
              gradient[0] = -area;
              gradient[1] = height * x * area;
              gradient[2] = height * y * area;
              gradient[3] = height * z * area;
            }
          }
          const depth: number = Math.min(
            2 * radius,
            Math.max(0, radius - height),
          );
          const volume: number = (Math.PI * (depth * depth) * (3 * radius - depth)) / 3;
          return [volume, volume];
        },
      };
    }
    case "box":
      return submergeBox(solid.halfExtents.x, solid.halfExtents.y, solid.halfExtents.z);
    case "hull": {
      const { faces } = buildPhysicalHullFaces(solid.points, false);
      if (!faces.length) return null;
      // The oriented loops already bound the hull. No draw normals, texture
      // coordinates or repeated face vertices are needed for a volume cut.
      const positions: number[] = [];
      const indices: number[] = [];
      const known = new Map<object, number>();
      for (const { loop } of faces) {
        let first: number = 0, previous: number = 0;
        for (let i: number = 0; i < loop.length; ++i) {
          const point = loop[i]!;
          let index: number | undefined = known.get(point);
          if (index === undefined) {
            index = positions.length / 3;
            known.set(point, index);
            positions.push(point.x, point.y, point.z);
          }
          if (i === 0) first = index;
          else if (i > 1) indices.push(first, previous, index);
          previous = index;
        }
      }
      return submergeFaces(positions, indices);
    }
    case "mesh":
      return solid.closed
        ? submergeFaces(solid.positions, solid.indices)
        : null;
    case "cylinder": {
      const { radius, halfLength } = solid;
      const directions: readonly (readonly [number, number])[] = ringDirections();
      const indices: readonly number[] = latheIndices(2);
      return between(
        [radius, radius / cosBinary64(Math.PI / SIDES)],
        (one) =>
          lathe(
            [
              [one, -halfLength],
              [one, halfLength],
            ],
            halfLength,
            directions,
            indices,
          ),
        (x, y, z) => radius * hypotBinary64(x, z) + halfLength * Math.abs(y),
        2 * Math.PI * (radius * radius) * halfLength,
      );
    }
    case "capsule": {
      const { radius, halfLength } = solid;
      const step: number = Math.PI / (2 * RINGS);
      // A chord of a circle comes nearer to its centre by the cosine of half its angle, along the
      // rings and across them.
      const near: number = cosBinary64(Math.PI / SIDES) * cosBinary64(step / 2);
      const directions: readonly (readonly [number, number])[] = ringDirections();
      const meridian: readonly (readonly [number, number, number])[] = [-1, 1].flatMap(
        (end: number) =>
          Array.from(
            { length: RINGS },
            (_, ring: number): readonly [number, number, number] => {
              const angle: number = step * (end < 0 ? ring + 1 - RINGS : ring);
              return [
                end,
                cosBinary64(angle),
                sinBinary64(angle),
              ];
            },
          ),
      );
      const indices: readonly number[] = latheIndices(meridian.length);
      return between(
        [radius, radius / near],
        (one) =>
          lathe(
            meridian.map(
              ([end, cos, sin]): readonly [number, number] => [
                one * cos,
                end * halfLength + one * sin,
              ],
            ),
            halfLength + one,
            directions,
            indices,
          ),
        (_x, y) => radius + halfLength * Math.abs(y),
        Math.PI * (radius * radius) * (2 * halfLength + (4 * radius) / 3),
      );
    }
    case "terrain":
      return null;
  }
}

/** Sides of the solids inside and around a round one. */
const SIDES: number = 64;

/** Rings from the side of a capsule to each of its poles. */
const RINGS: number = 8;

/**
 * Exact cancellation-free closed-form submerged volume of an axis-aligned box
 * `[-hx, hx] x [-hy, hy] x [-hz, hz]` below `height + x*X + y*Y + z*Z <= 0`.
 */
function submergeBox(hx: number, hy: number, hz: number): ISubmergible {
  const whole: number = 8 * hx * hy * hz;
  const arm: number = hypotBinary64(hx, hy, hz);
  let section: ReturnType<typeof boxSection> | undefined;
  return {
    arm,
    below: (height, nx, ny, nz, gradient) => {
      if (gradient) clear(gradient);
      if (whole <= 0) return [0, 0];
      let w0: number = 2 * hx * Math.abs(nx);
      let w1: number = 2 * hy * Math.abs(ny);
      let w2: number = 2 * hz * Math.abs(nz);
      // Sort projected extents so 0 <= w0 <= w1 <= w2 without allocation.
      if (w0 > w1) {
        const tmp = w0;
        w0 = w1;
        w1 = tmp;
      }
      if (w1 > w2) {
        const tmp = w1;
        w1 = w2;
        w2 = tmp;
      }
      if (w0 > w1) {
        const tmp = w0;
        w0 = w1;
        w1 = tmp;
      }
      const sum: number = w0 + w1 + w2;
      const reach: number = 0.5 * sum;
      if (gradient && Math.abs(height) <= reach)
        (section ??= boxSection(hx, hy, hz))(height, nx, ny, nz, gradient);
      if (height >= reach) return [0, 0];
      if (height <= -reach) return [whole, whole];
      // Reflect the plane before subtraction to preserve a shallow cap.
      const mirror: boolean = height < 0;
      const d: number = reach - Math.abs(height);
      let share: number;
      if (w1 === 0) {
        share = d / w2;
      } else if (d <= w0) {
        share = (d * d * d) / (6 * w0 * w1 * w2);
      } else if (d <= w1) {
        share = (3 * d * (d - w0) + w0 * w0) / (6 * w1 * w2);
      } else if (d <= w2) {
        if (d <= w0 + w1) {
          const e1 = d - w1;
          share = (3 * d * (d - w0) + w0 * w0) / (6 * w1 * w2) -
            (e1 * e1 * e1) / (6 * w0 * w1 * w2);
        } else {
          share = (2 * d - w0 - w1) / (2 * w2);
        }
      } else {
        const e1 = d - w1;
        const e2 = d - w2;
        share = (3 * d * (d - w0) + w0 * w0) / (6 * w1 * w2) -
          (e1 * e1 * e1 + e2 * e2 * e2) / (6 * w0 * w1 * w2);
      }
      const volume: number = whole * (mirror ? 1 - share : share);
      return [volume, volume];
    },
  };
}

/**
 * What lies between a solid of flat faces inside of a round one and one around it. Where the
 * plane does not cut the round one, its own volume answers.
 *
 * @param radii The radius of the solid inside and of the one around.
 * @param reachOf How far the round one stands up and down from its origin along the plane's normal.
 * @param whole Volume of the round one.
 */
function between(
  radii: readonly [inside: number, around: number],
  shape: (radius: number) => ISubmergible,
  reachOf: (x: number, y: number, z: number) => number,
  whole: number,
): ISubmergible {
  const [inner, outer]: readonly [ISubmergible, ISubmergible] = [
    shape(radii[0]),
    shape(radii[1]),
  ];
  return {
    arm: outer.arm,
    below: (height, x, y, z, gradient) => {
      if (gradient) clear(gradient);
      const reach: number = reachOf(x, y, z);
      if (height >= reach) return [0, 0];
      if (height <= -reach) return [whole, whole];
      const low: number = inner.below(height, x, y, z, gradient)[0];
      if (!gradient) return [low, outer.below(height, x, y, z)[1]];
      const a = gradient[0]!, b = gradient[1]!, c = gradient[2]!, d = gradient[3]!;
      const high: number = outer.below(height, x, y, z, gradient)[1];
      gradient[0] = (a + gradient[0]!) / 2;
      gradient[1] = (b + gradient[1]!) / 2;
      gradient[2] = (c + gradient[2]!) / 2;
      gradient[3] = (d + gradient[3]!) / 2;
      return [low, high];
    },
  };
}

/** Unit horizontal directions of a `SIDES`-sided ring around `Y`. */
function ringDirections(): readonly (readonly [number, number])[] {
  return Array.from({ length: SIDES }, (_, side: number): readonly [number, number] => {
    const angle: number = (2 * Math.PI * side) / SIDES;
    return [
      cosBinary64(angle),
      sinBinary64(angle),
    ];
  });
}

/** Triangle indices of a `SIDES`-sided lathe with `ringCount` rings. */
function latheIndices(ringCount: number): readonly number[] {
  const indices: number[] = [];
  const top: number = ringCount - 1;
  for (let side: number = 0; side < SIDES; ++side) {
    const own: number = 2 + ringCount * side;
    const next: number = 2 + ringCount * ((side + 1) % SIDES);
    indices.push(0, own, next, 1, next + top, own + top);
    for (let ring: number = 0; ring < top; ++ring) {
      const low: number = own + ring;
      const high: number = low + 1;
      const nextLow: number = next + ring;
      const nextHigh: number = nextLow + 1;
      indices.push(low, high, nextHigh, low, nextHigh, nextLow);
    }
  }
  return indices;
}

/**
 * A solid of flat faces about `Y`, whose rings have the same number of sides.
 *
 * @param rings The radius and the height of each ring, from the lowest on.
 * @param half The height of its upper middle, and the depth of its lower one.
 */
function lathe(
  rings: readonly (readonly [radius: number, height: number])[],
  half: number,
  directions: readonly (readonly [number, number])[],
  indices: readonly number[],
): ISubmergible {
  const positions = new Float64Array(3 * (2 + directions.length * rings.length));
  positions[1] = -half;
  positions[4] = half;
  let offset: number = 6;
  for (const [x, z] of directions)
    for (const [radius, height] of rings) {
      positions[offset] = radius * x;
      positions[offset + 1] = height;
      positions[offset + 2] = radius * z;
      offset += 3;
    }
  return submergeFaces(positions, indices);
}

function submergeFaces(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): ISubmergible {
  const vertexCount: number = Math.floor(positions.length / 3);
  const faceCount: number = Math.floor(indices.length / 3);
  const px = new Float64Array(vertexCount);
  const py = new Float64Array(vertexCount);
  const pz = new Float64Array(vertexCount);
  let arm: number = 0;
  for (let i = 0; i < vertexCount; ++i) {
    const x = positions[3 * i]!;
    const y = positions[3 * i + 1]!;
    const z = positions[3 * i + 2]!;
    px[i] = x;
    py[i] = y;
    pz[i] = z;
    const dist = hypotBinary64(x, y, z);
    if (dist > arm) arm = dist;
  }
  // Shift face precomputations by the first vertex to avoid far-origin cancellation.
  const ox = vertexCount > 0 ? px[0]! : 0;
  const oy = vertexCount > 0 ? py[0]! : 0;
  const oz = vertexCount > 0 ? pz[0]! : 0;
  let totalVolume: number | undefined;
  let planes:
    | {
        readonly v0: Float64Array;
        readonly fnx: Float64Array;
        readonly fny: Float64Array;
        readonly fnz: Float64Array;
      }
    | undefined;
  const volumeOf = (): number => {
    let sum: number = 0;
    for (let f = 0; f < faceCount; ++f) {
      const base = 3 * f;
      const a = indices[base]!;
      const b = indices[base + 1]!;
      const c = indices[base + 2]!;
      const ax = px[a]! - ox;
      const ay = py[a]! - oy;
      const az = pz[a]! - oz;
      const abx = px[b]! - px[a]!;
      const aby = py[b]! - py[a]!;
      const abz = pz[b]! - pz[a]!;
      const acx = px[c]! - px[a]!;
      const acy = py[c]! - py[a]!;
      const acz = pz[c]! - pz[a]!;
      sum += (ax * (aby * acz - abz * acy) +
        ay * (abz * acx - abx * acz) +
        az * (abx * acy - aby * acx)) / 6;
    }
    totalVolume = sum;
    return sum;
  };
  const preparePlanes = () => {
    const v0 = new Float64Array(faceCount);
    const fnx = new Float64Array(faceCount);
    const fny = new Float64Array(faceCount);
    const fnz = new Float64Array(faceCount);
    let sum: number = 0;
    for (let f = 0; f < faceCount; ++f) {
      const base = 3 * f;
      const a = indices[base]!;
      const b = indices[base + 1]!;
      const c = indices[base + 2]!;
      const ax = px[a]! - ox;
      const ay = py[a]! - oy;
      const az = pz[a]! - oz;
      const abx = px[b]! - px[a]!;
      const aby = py[b]! - py[a]!;
      const abz = pz[b]! - pz[a]!;
      const acx = px[c]! - px[a]!;
      const acy = py[c]! - py[a]!;
      const acz = pz[c]! - pz[a]!;
      const cx = (aby * acz - abz * acy) / 6;
      const cy = (abz * acx - abx * acz) / 6;
      const cz = (abx * acy - aby * acx) / 6;
      const vol = ax * cx + ay * cy + az * cz;
      fnx[f] = cx;
      fny[f] = cy;
      fnz[f] = cz;
      v0[f] = vol;
      sum += vol;
    }
    totalVolume = sum;
    planes = { v0, fnx, fny, fnz };
    return planes;
  };
  const heights = new Float64Array(vertexCount);
  return {
    arm,
    below: (height, x, y, z, gradient) => {
      if (gradient) clear(gradient);
      let least: number = Infinity;
      let greatest: number = -Infinity;
      let apex: number = 0;
      for (let i = 0; i < vertexCount; ++i) {
        const h: number = planeHeight(height, x, y, z, px[i]!, py[i]!, pz[i]!);
        heights[i] = h;
        if (h < least) {
          least = h;
          apex = i;
        }
        if (h > greatest) greatest = h;
      }
      const section = gradient && least <= 0 && greatest >= 0
        ? sectionMoments(px, py, pz, heights, x, y, z, gradient)
        : undefined;
      if (section && (least === 0 || greatest === 0))
        for (let i: number = 0; i < 3 * faceCount; i += 3)
          section(indices[i]!, indices[i + 1]!, indices[i + 2]!);
      if (least >= 0) return [0, 0];
      if (greatest <= 0) {
        const vol = totalVolume ?? volumeOf();
        return [vol, vol];
      }
      const { v0, fnx, fny, fnz } = planes ?? preparePlanes();
      const qx = px[apex]! - ox;
      const qy = py[apex]! - oy;
      const qz = pz[apex]! - oz;
      let volume: number = 0;
      for (let f = 0; f < faceCount; ++f) {
        const base = 3 * f;
        const a = indices[base]!;
        const b = indices[base + 1]!;
        const c = indices[base + 2]!;
        section?.(a, b, c);
        if (a === apex || b === apex || c === apex) continue;
        const signed = v0[f]! - (fnx[f]! * qx + fny[f]! * qy + fnz[f]! * qz);
        volume += signed * shareBelow4(least, heights[a]!, heights[b]!, heights[c]!);
      }
      return [volume, volume];
    },
  };
}

/** Zero-allocation share of a tetrahedron below 0 given `h0 < 0` (the lowest vertex). */
function shareBelow4(h0: number, h1: number, h2: number, h3: number): number {
  const b1 = h1 < 0;
  const b2 = h2 < 0;
  const b3 = h3 < 0;
  if (b1 && b2 && b3) return 1;
  if (!b1 && !b2 && !b3)
    return (h0 / (h0 - h1)) * (h0 / (h0 - h2)) * (h0 / (h0 - h3));
  if (b1 && b2)
    return 1 - (h3 / (h3 - h0)) * (h3 / (h3 - h1)) * (h3 / (h3 - h2));
  if (b1 && b3)
    return 1 - (h2 / (h2 - h0)) * (h2 / (h2 - h1)) * (h2 / (h2 - h3));
  if (b2 && b3)
    return 1 - (h1 / (h1 - h0)) * (h1 / (h1 - h2)) * (h1 / (h1 - h3));
  // Exactly two corners below (h0 and one of h1, h2, h3) and two above.
  const b = b1 ? h1 : b2 ? h2 : h3;
  const c = b1 ? h2 : h1;
  const d = b3 ? h2 : h3;
  const ac = h0 / (h0 - c);
  const ad = h0 / (h0 - d);
  const bc = b / (b - c);
  const bd = b / (b - d);
  return ac * ad + ad * bc * (1 - ac) + bc * bd * (1 - ad);
}


function clear(gradient: number[]): void {
  gradient[0] = gradient[1] = gradient[2] = gradient[3] = 0;
}

/** Recover the sign before a rounded height assigns a vertex to the wrong side. */
function planeHeight(
  height: number, x: number, y: number, z: number,
  px: number, py: number, pz: number,
): number {
  const a: number = px * x, b: number = py * y, c: number = pz * z;
  const h: number = height + a + b + c;
  // Three products and three additions, each acting on at most four terms.
  const error: number = 16 * (Number.EPSILON *
    Math.max(Math.abs(height), Math.abs(a), Math.abs(b), Math.abs(c)) + Number.MIN_VALUE);
  // The partial sum can overflow even when the final height is representable.
  if (Math.abs(h) < Infinity && Math.abs(h) > error) return h;
  const g: bigint[] = finiteBinary64Grid([1, height, x, y, z, px, py, pz]);
  const numerator: bigint = g[0]! * g[1]! + g[2]! * g[5]! + g[3]! * g[6]! + g[4]! * g[7]!;
  if (numerator === 0n) return 0;
  const value: number = roundMotionKeyFraction({ numerator, denominator: g[0]! * g[0]! });
  if (value === 0 || Math.abs(value) === Infinity)
    throw new RangeError("A cutting plane height is outside the binary64 range.");
  return value;
}

/** Only a requested first variation needs the box's oriented face boundaries. */
function boxSection(hx: number, hy: number, hz: number) {
  const px = new Float64Array(8), py = new Float64Array(8), pz = new Float64Array(8);
  const heights = new Float64Array(8);
  for (let i: number = 0; i < 8; ++i) {
    px[i] = (i & 1) === 0 ? -hx : hx;
    py[i] = (i & 2) === 0 ? -hy : hy;
    pz[i] = (i & 4) === 0 ? -hz : hz;
  }
  return (height: number, x: number, y: number, z: number, gradient: number[]): void => {
    for (let i: number = 0; i < 8; ++i)
      heights[i] = planeHeight(height, x, y, z, px[i]!, py[i]!, pz[i]!);
    const section = sectionMoments(px, py, pz, heights, x, y, z, gradient);
    section(1, 3, 7, 5);
    section(0, 4, 6, 2);
    section(2, 6, 7, 3);
    section(0, 1, 5, 4);
    section(4, 5, 7, 6);
    section(0, 2, 3, 1);
  };
}
