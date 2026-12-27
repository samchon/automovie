import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanPlacedSkinMark,
  IAutoMovieHumanSkinPlace,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanPlacedSkinMark } from "./IHumanPlacedSkinMark";

/**
 * Find the skin under stated places.
 *
 * A place is the first skin through which its ray leaves the body. A line is a row of discs
 * a quarter of its width apart. Their rays turn evenly from the one of its first end to the
 * one of its other end, so the line follows the skin between them.
 *
 * @param skin The skin at rest.
 * @param placed Authored places.
 * @param sizeMm Diameter of a mark that states none, millimetres.
 * @param miss Takes the number of a mark that no skin lies under, with the reason.
 */
export function castHumanSkinMarks(
  skin: ISkin,
  placed: readonly IAutoMovieHumanPlacedSkinMark[],
  sizeMm: number,
  miss: (mark: number, reason: string) => void,
): readonly IHumanPlacedSkinMark[] {
  const out: IHumanPlacedSkinMark[] = [];
  placed.forEach((mark: IAutoMovieHumanPlacedSkinMark, i: number): void => {
    const diameterMm: number = mark.sizeMm ?? sizeMm;
    const from: IRay | string = aim(skin.bones, mark.at);
    const until: IRay | string = mark.to === undefined
      ? from
      : aim(skin.bones, mark.to);
    if (typeof from === "string" || typeof until === "string") {
      miss(i, typeof from === "string" ? from : (until as string));
      return;
    }
    const first: IHit | null = shoot(skin, from);
    const last: IHit | null = mark.to === undefined
      ? first
      : shoot(skin, until);
    if (first === null || last === null) {
      miss(i, "Its ray meets no open skin.");
      return;
    }
    out.push({ triangle: first.triangle, weights: first.weights, diameterMm });
    if (mark.to === undefined) return;
    const length: number = V.distance(first.point, last.point);
    const steps: number = Math.min(MOST, Math.ceil((4000 * length) / diameterMm));
    for (let k: number = 1; k < steps; ++k) {
      const direction: AutoMovieVector3Tuple | null = unit(lerp(from.direction, until.direction, k / steps));
      const hit: IHit | null = direction &&
        shoot(skin, { origin: lerp(from.origin, until.origin, k / steps), direction });
      if (hit !== null)
        out.push({ triangle: hit.triangle, weights: hit.weights, diameterMm });
    }
    out.push({ triangle: last.triangle, weights: last.weights, diameterMm });
  });
  return out;
}

/** Skin that marks are put on. */
interface ISkin {
  /** Rest positions, metres. */
  readonly positions: ArrayLike<number>;

  /** Corners of the triangles, three per triangle, outward by the right hand. */
  readonly corners: ArrayLike<number>;

  /** Joints at rest. */
  readonly bones: readonly IAutoMovieResolvedBone[];

  /** One per triangle that no mark reaches. */
  readonly closed: Uint8Array;
}

/** A ray from the skeleton. */
interface IRay {
  readonly origin: AutoMovieVector3Tuple;
  readonly direction: AutoMovieVector3Tuple;
}

/** Where a ray leaves the body. */
interface IHit extends Pick<IHumanPlacedSkinMark, "triangle" | "weights"> {
  readonly point: AutoMovieVector3Tuple;
}

/** Ray of a place, or why it has none. */
function aim(
  bones: readonly IAutoMovieResolvedBone[],
  { joint, until, along, toward }: IAutoMovieHumanSkinPlace,
): IRay | string {
  const from: AutoMovieVector3Tuple | null = find(bones, joint);
  if (from === null) return `This body has no joint ${joint}.`;
  const next: AutoMovieVector3Tuple | null = until === undefined
    ? from
    : find(bones, until);
  if (next === null) return `This body has no joint ${until}.`;
  const direction: AutoMovieVector3Tuple | null = unit([
    toward.x,
    toward.y,
    toward.z,
  ]);
  return direction === null
    ? "Its direction has no length."
    : {
        origin: lerp(from, next, Math.min(1, Math.max(0, along ?? 0))),
        direction,
      };
}

function find(
  bones: readonly IAutoMovieResolvedBone[],
  joint: string,
): AutoMovieVector3Tuple | null {
  const found: IAutoMovieResolvedBone | undefined = bones.find(
    ({ bone }: IAutoMovieResolvedBone): boolean => bone === joint,
  );
  return found === undefined
    ? null
    : [found.worldPosition.x, found.worldPosition.y, found.worldPosition.z];
}

/**
 * The nearest open triangle that faces along the ray and is met by it.
 *
 * @reference Möller and Trumbore 1997, "Fast, Minimum Storage Ray/Triangle Intersection":
 *   the test of one triangle.
 */
function shoot(
  { positions, corners, closed }: ISkin,
  { origin: [ox, oy, oz], direction: [dx, dy, dz] }: IRay,
): IHit | null {
  let near: number = Infinity;
  let hit: Pick<IHit, "triangle" | "weights"> | null = null;
  for (let t: number = 0; t < closed.length; ++t) {
    if (closed[t] === 1) continue;
    const a: number = 3 * corners[3 * t]!;
    const b: number = 3 * corners[3 * t + 1]!;
    const c: number = 3 * corners[3 * t + 2]!;
    const [ux, uy, uz]: AutoMovieVector3Tuple = [
      positions[b]! - positions[a]!,
      positions[b + 1]! - positions[a + 1]!,
      positions[b + 2]! - positions[a + 2]!,
    ];
    const [vx, vy, vz]: AutoMovieVector3Tuple = [
      positions[c]! - positions[a]!,
      positions[c + 1]! - positions[a + 1]!,
      positions[c + 2]! - positions[a + 2]!,
    ];
    const [px, py, pz]: AutoMovieVector3Tuple = [
      dy * vz - dz * vy,
      dz * vx - dx * vz,
      dx * vy - dy * vx,
    ];
    // Below zero where the outward normal agrees with the ray.
    const facing: number = ux * px + uy * py + uz * pz;
    if (facing >= 0) continue;
    const [sx, sy, sz]: AutoMovieVector3Tuple = [
      ox - positions[a]!,
      oy - positions[a + 1]!,
      oz - positions[a + 2]!,
    ];
    const u: number = (sx * px + sy * py + sz * pz) / facing;
    if (u < 0 || u > 1) continue;
    const [qx, qy, qz]: AutoMovieVector3Tuple = [
      sy * uz - sz * uy,
      sz * ux - sx * uz,
      sx * uy - sy * ux,
    ];
    const v: number = (dx * qx + dy * qy + dz * qz) / facing;
    if (v < 0 || u + v > 1) continue;
    const far: number = (vx * qx + vy * qy + vz * qz) / facing;
    if (far <= 0 || far >= near) continue;
    near = far;
    hit = { triangle: t, weights: [1 - u - v, u, v] };
  }
  return hit &&
    { ...hit, point: [ox + near * dx, oy + near * dy, oz + near * dz] };
}

function lerp(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  share: number,
): AutoMovieVector3Tuple {
  return [
    a[0] + share * (b[0] - a[0]),
    a[1] + share * (b[1] - a[1]),
    a[2] + share * (b[2] - a[2]),
  ];
}

function unit([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
  const length: number = V.norm([x, y, z]);
  return length > 0 && length < Infinity
    ? [x / length, y / length, z / length]
    : null;
}

/** Own: most discs of one line. A longer one spaces them wider. */
const MOST: number = 512;
