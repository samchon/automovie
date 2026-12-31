import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
  if (placed.length === 0) return [];
  const boneMap: ReadonlyMap<string, AutoMovieVector3Tuple> = mapBones(skin.bones);
  const grid: IRayGrid | null = (
    skin.closed.length >= GRID_THRESHOLD &&
    (placed.length > 1 || placed.some((mark: IAutoMovieHumanPlacedSkinMark): boolean => mark.to !== undefined))
  )
    ? buildRayGrid(skin)
    : null;
  const cast = (ray: IRay): IHit | null => grid === null ? shoot(skin, ray) : shootGrid(skin, grid, ray);
  const out: IHumanPlacedSkinMark[] = [];
  placed.forEach((mark: IAutoMovieHumanPlacedSkinMark, i: number): void => {
    const diameterMm: number = mark.sizeMm ?? sizeMm;
    const from: IRay | string = aim(boneMap, mark.at);
    const until: IRay | string = mark.to === undefined
      ? from
      : aim(boneMap, mark.to);
    if (typeof from === "string" || typeof until === "string") {
      miss(i, typeof from === "string" ? from : (until as string));
      return;
    }
    const first: IHit | null = cast(from);
    const last: IHit | null = mark.to === undefined
      ? first
      : cast(until);
    if (first === null || last === null) {
      miss(i, "Its ray meets no open skin.");
      return;
    }
    out.push({ triangle: first.triangle, weights: first.weights, diameterMm });
    if (mark.to === undefined) return;
    const length: number = AutoMovieGeometrySolidVector.distance(first.point, last.point);
    const steps: number = Math.min(MOST, Math.ceil((4000 * length) / diameterMm));
    for (let k: number = 1; k < steps; ++k) {
      const direction: AutoMovieVector3Tuple | null = unit(lerp(from.direction, until.direction, k / steps));
      const hit: IHit | null = direction &&
        cast({ origin: lerp(from.origin, until.origin, k / steps), direction });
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

/** Uniform 3D grid over open triangles for exact DDA ray traversal. */
interface IRayGrid {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly cell: number;
  readonly invCell: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly strideY: number;
  readonly strideZ: number;
  readonly buckets: readonly (readonly number[])[];
  readonly stamp: Uint32Array;
  rayId: number;
}

function mapBones(
  bones: readonly IAutoMovieResolvedBone[],
): Map<string, AutoMovieVector3Tuple> {
  const out: Map<string, AutoMovieVector3Tuple> = new Map();
  for (let i: number = 0; i < bones.length; ++i) {
    const entry: IAutoMovieResolvedBone = bones[i]!;
    if (!out.has(entry.bone))
      out.set(entry.bone, [entry.worldPosition.x, entry.worldPosition.y, entry.worldPosition.z]);
  }
  return out;
}

/** Ray of a place, or why it has none. */
function aim(
  bones: ReadonlyMap<string, AutoMovieVector3Tuple>,
  { joint, until, along, toward }: IAutoMovieHumanSkinPlace,
): IRay | string {
  const from: AutoMovieVector3Tuple | undefined = bones.get(joint);
  if (from === undefined) return `This body has no joint ${joint}.`;
  const next: AutoMovieVector3Tuple | undefined = until === undefined
    ? from
    : bones.get(until);
  if (next === undefined) return `This body has no joint ${until}.`;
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

function buildRayGrid({ positions, corners, closed }: ISkin): IRayGrid {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let t: number = 0; t < closed.length; ++t) {
    if (closed[t] === 1) continue;
    for (let k: number = 0; k < 3; ++k) {
      const v: number = 3 * corners[3 * t + k]!;
      const x: number = positions[v]!;
      const y: number = positions[v + 1]!;
      const z: number = positions[v + 2]!;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
  }
  if (minX === Infinity) {
    return {
      minX: 0, minY: 0, minZ: 0, maxX: -1, maxY: -1, maxZ: -1,
      cell: 1, invCell: 1, nx: 0, ny: 0, nz: 0, strideY: 0, strideZ: 0,
      buckets: [], stamp: new Uint32Array(0), rayId: 0,
    };
  }
  const extent: number = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  const cell: number = extent > 0 ? extent / GRID_SIDE : 1;
  const invCell: number = 1 / cell;
  const nx: number = Math.max(1, Math.min(GRID_SIDE, Math.ceil((maxX - minX) * invCell)));
  const ny: number = Math.max(1, Math.min(GRID_SIDE, Math.ceil((maxY - minY) * invCell)));
  const nz: number = Math.max(1, Math.min(GRID_SIDE, Math.ceil((maxZ - minZ) * invCell)));
  const strideY: number = nx;
  const strideZ: number = nx * ny;
  const buckets: number[][] = Array.from({ length: strideZ * nz }, (): number[] => []);
  for (let t: number = 0; t < closed.length; ++t) {
    if (closed[t] === 1) continue;
    const a: number = 3 * corners[3 * t]!;
    const b: number = 3 * corners[3 * t + 1]!;
    const c: number = 3 * corners[3 * t + 2]!;
    const tMinX: number = Math.min(positions[a]!, positions[b]!, positions[c]!) - GRID_PAD;
    const tMaxX: number = Math.max(positions[a]!, positions[b]!, positions[c]!) + GRID_PAD;
    const tMinY: number = Math.min(positions[a + 1]!, positions[b + 1]!, positions[c + 1]!) - GRID_PAD;
    const tMaxY: number = Math.max(positions[a + 1]!, positions[b + 1]!, positions[c + 1]!) + GRID_PAD;
    const tMinZ: number = Math.min(positions[a + 2]!, positions[b + 2]!, positions[c + 2]!) - GRID_PAD;
    const tMaxZ: number = Math.max(positions[a + 2]!, positions[b + 2]!, positions[c + 2]!) + GRID_PAD;
    const ix0: number = Math.max(0, Math.min(nx - 1, Math.floor((tMinX - minX) * invCell)));
    const ix1: number = Math.max(0, Math.min(nx - 1, Math.floor((tMaxX - minX) * invCell)));
    const iy0: number = Math.max(0, Math.min(ny - 1, Math.floor((tMinY - minY) * invCell)));
    const iy1: number = Math.max(0, Math.min(ny - 1, Math.floor((tMaxY - minY) * invCell)));
    const iz0: number = Math.max(0, Math.min(nz - 1, Math.floor((tMinZ - minZ) * invCell)));
    const iz1: number = Math.max(0, Math.min(nz - 1, Math.floor((tMaxZ - minZ) * invCell)));
    for (let iz: number = iz0; iz <= iz1; ++iz) {
      const zOff: number = iz * strideZ;
      for (let iy: number = iy0; iy <= iy1; ++iy) {
        const yOff: number = zOff + iy * strideY;
        for (let ix: number = ix0; ix <= ix1; ++ix)
          buckets[yOff + ix]!.push(t);
      }
    }
  }
  return {
    minX, minY, minZ, maxX, maxY, maxZ, cell, invCell, nx, ny, nz, strideY, strideZ,
    buckets, stamp: new Uint32Array(closed.length), rayId: 0,
  };
}

/**
 * Traverse open triangles along a ray in a 3D grid using Amanatides-Woo DDA.
 *
 * @reference Amanatides and Woo 1987, "A Fast Voxel Traversal Algorithm for Ray Tracing"
 * @reference Möller and Trumbore 1997, "Fast, Minimum Storage Ray/Triangle Intersection"
 */
function shootGrid(
  { positions, corners }: ISkin,
  grid: IRayGrid,
  { origin: [ox, oy, oz], direction: [dx, dy, dz] }: IRay,
): IHit | null {
  if (grid.nx === 0) return null;
  const { minX, minY, minZ, maxX, maxY, maxZ, cell, invCell, nx, ny, nz, strideY, strideZ, buckets, stamp } = grid;
  let tEnter: number = 0;
  let tExit: number = Infinity;
  if (dx === 0) {
    if (ox < minX - GRID_PAD || ox > maxX + GRID_PAD) return null;
  } else {
    const inv: number = 1 / dx;
    const t0: number = (minX - GRID_PAD - ox) * inv;
    const t1: number = (maxX + GRID_PAD - ox) * inv;
    tEnter = Math.max(tEnter, Math.min(t0, t1));
    tExit = Math.min(tExit, Math.max(t0, t1));
  }
  if (dy === 0) {
    if (oy < minY - GRID_PAD || oy > maxY + GRID_PAD) return null;
  } else {
    const inv: number = 1 / dy;
    const t0: number = (minY - GRID_PAD - oy) * inv;
    const t1: number = (maxY + GRID_PAD - oy) * inv;
    tEnter = Math.max(tEnter, Math.min(t0, t1));
    tExit = Math.min(tExit, Math.max(t0, t1));
  }
  if (dz === 0) {
    if (oz < minZ - GRID_PAD || oz > maxZ + GRID_PAD) return null;
  } else {
    const inv: number = 1 / dz;
    const t0: number = (minZ - GRID_PAD - oz) * inv;
    const t1: number = (maxZ + GRID_PAD - oz) * inv;
    tEnter = Math.max(tEnter, Math.min(t0, t1));
    tExit = Math.min(tExit, Math.max(t0, t1));
  }
  if (tExit < tEnter) return null;

  let tCur: number = tEnter;
  const sx: number = ox + tCur * dx;
  const sy: number = oy + tCur * dy;
  const sz: number = oz + tCur * dz;
  let ix: number = Math.max(0, Math.min(nx - 1, Math.floor((sx - minX) * invCell)));
  let iy: number = Math.max(0, Math.min(ny - 1, Math.floor((sy - minY) * invCell)));
  let iz: number = Math.max(0, Math.min(nz - 1, Math.floor((sz - minZ) * invCell)));
  const stepX: number = dx > 0 ? 1 : dx < 0 ? -1 : 0;
  const stepY: number = dy > 0 ? 1 : dy < 0 ? -1 : 0;
  const stepZ: number = dz > 0 ? 1 : dz < 0 ? -1 : 0;
  const tDeltaX: number = dx !== 0 ? Math.abs(cell / dx) : Infinity;
  const tDeltaY: number = dy !== 0 ? Math.abs(cell / dy) : Infinity;
  const tDeltaZ: number = dz !== 0 ? Math.abs(cell / dz) : Infinity;
  let tMaxX: number = dx !== 0 ? (minX + (stepX > 0 ? ix + 1 : ix) * cell - ox) / dx : Infinity;
  let tMaxY: number = dy !== 0 ? (minY + (stepY > 0 ? iy + 1 : iy) * cell - oy) / dy : Infinity;
  let tMaxZ: number = dz !== 0 ? (minZ + (stepZ > 0 ? iz + 1 : iz) * cell - oz) / dz : Infinity;

  const rayId: number = ++grid.rayId;
  let near: number = Infinity;
  let hit: Pick<IHit, "triangle" | "weights"> | null = null;
  while (ix >= 0 && ix < nx && iy >= 0 && iy < ny && iz >= 0 && iz < nz) {
    if (tCur > near + GRID_PAD) break;
    const list: readonly number[] = buckets[iz * strideZ + iy * strideY + ix]!;
    for (let k: number = 0; k < list.length; ++k) {
      const t: number = list[k]!;
      if (stamp[t] === rayId) continue;
      stamp[t] = rayId;
      const tested: { readonly far: number; readonly weights: AutoMovieVector3Tuple } | null = testTriangle(
        positions, corners, t, ox, oy, oz, dx, dy, dz, near,
      );
      if (tested !== null) {
        near = tested.far;
        hit = { triangle: t, weights: tested.weights };
      }
    }
    if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
      tCur = tMaxX;
      tMaxX += tDeltaX;
      ix += stepX;
    } else if (tMaxY <= tMaxZ) {
      tCur = tMaxY;
      tMaxY += tDeltaY;
      iy += stepY;
    } else {
      tCur = tMaxZ;
      tMaxZ += tDeltaZ;
      iz += stepZ;
    }
  }
  return hit && { ...hit, point: [ox + near * dx, oy + near * dy, oz + near * dz] };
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
    const tested: { readonly far: number; readonly weights: AutoMovieVector3Tuple } | null = testTriangle(
      positions, corners, t, ox, oy, oz, dx, dy, dz, near,
    );
    if (tested !== null) {
      near = tested.far;
      hit = { triangle: t, weights: tested.weights };
    }
  }
  return hit &&
    { ...hit, point: [ox + near * dx, oy + near * dy, oz + near * dz] };
}

function testTriangle(
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
  t: number,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  near: number,
): { readonly far: number; readonly weights: AutoMovieVector3Tuple } | null {
  const a: number = 3 * corners[3 * t]!;
  const b: number = 3 * corners[3 * t + 1]!;
  const c: number = 3 * corners[3 * t + 2]!;
  const ux: number = positions[b]! - positions[a]!;
  const uy: number = positions[b + 1]! - positions[a + 1]!;
  const uz: number = positions[b + 2]! - positions[a + 2]!;
  const vx: number = positions[c]! - positions[a]!;
  const vy: number = positions[c + 1]! - positions[a + 1]!;
  const vz: number = positions[c + 2]! - positions[a + 2]!;
  const px: number = dy * vz - dz * vy;
  const py: number = dz * vx - dx * vz;
  const pz: number = dx * vy - dy * vx;
  // Below zero where the outward normal agrees with the ray.
  const facing: number = ux * px + uy * py + uz * pz;
  if (facing >= 0) return null;
  const sx: number = ox - positions[a]!;
  const sy: number = oy - positions[a + 1]!;
  const sz: number = oz - positions[a + 2]!;
  const u: number = (sx * px + sy * py + sz * pz) / facing;
  if (u < 0 || u > 1) return null;
  const qx: number = sy * uz - sz * uy;
  const qy: number = sz * ux - sx * uz;
  const qz: number = sx * uy - sy * ux;
  const v: number = (dx * qx + dy * qy + dz * qz) / facing;
  if (v < 0 || u + v > 1) return null;
  const far: number = (vx * qx + vy * qy + vz * qz) / facing;
  if (far <= 0 || far >= near) return null;
  return { far, weights: [1 - u - v, u, v] };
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
  const length: number = AutoMovieGeometrySolidVector.norm([x, y, z]);
  return length > 0 && length < Infinity
    ? [x / length, y / length, z / length]
    : null;
}

/** Own: most discs of one line. A longer one spaces them wider. */
const MOST: number = 512;

/** Minimum triangle count before building a 3D DDA grid pays off over linear scanning. */
const GRID_THRESHOLD: number = 64;

/** Maximum cells along the longest mesh axis in the 3D ray grid. */
const GRID_SIDE: number = 24;

/** Boundary padding in metres so triangles touching cell planes appear in both neighbouring cells. */
const GRID_PAD: number = 1e-9;
