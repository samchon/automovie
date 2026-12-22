import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";

/**
 * Prepare the convex outline that a level cut hangs from.
 *
 * Long hair spans the hollows behind the ear and under the occiput and falls
 * straight from the widest part of the head. The outline is the convex hull of
 * the roots and of the skin behind the head's middle above the hem, extended
 * straight down. The face stays out of it, because hair falls beside the face.
 *
 * The hull is cut by planes 10 degrees apart whose normals never point down.
 * The inverse of its distance from the head's centre is tabulated every 5
 * degrees, which misses a straight wall by 0.1 percent near its own height.
 *
 * @param cranium Head whose centre lies inside the outline.
 * @param roots Roots of the cut on the skin, figure metres.
 * @param hem Height of the cut, figure metres.
 * @returns Distance from the centre to the outline along a unit direction,
 *   Infinity where the outline is open below.
 */
export function prepareHumanHairOutline(
  cranium: Pick<IHumanHairCranium, "centre" | "surface">,
  roots: readonly AutoMovieVector3Tuple[],
  hem: number,
): (direction: AutoMovieVector3Tuple) => number {
  const [cx, cy, cz]: AutoMovieVector3Tuple = cranium.centre;
  const offsets: number[] = [];
  for (const root of roots) offsets.push(root[0] - cx, root[1] - cy, root[2] - cz);
  if (cranium.surface !== undefined) {
    const positions: ArrayLike<number> = viewPreparedMesh(cranium.surface).positions;
    for (let i: number = 0; i < positions.length; i += 3)
      if (positions[i]! < cx && positions[i + 1]! > hem)
        offsets.push(positions[i]! - cx, positions[i + 1]! - cy, positions[i + 2]! - cz);
  }

  /** Plane normals over their distance from the centre. */
  const planes: number[] = [];
  for (let tier: number = 0; tier <= 9; ++tier)
    for (let turn: number = 0; turn < (tier === 9 ? 1 : 36); ++turn) {
      const [nx, ny, nz]: AutoMovieVector3Tuple = point(10 * tier, 10 * turn);
      let reach: number = 0;
      for (let i: number = 0; i < offsets.length; i += 3)
        reach = Math.max(
          reach,
          nx * offsets[i]! + ny * offsets[i + 1]! + nz * offsets[i + 2]!,
        );
      if (reach > 0) planes.push(nx / reach, ny / reach, nz / reach);
    }

  const table: Float64Array = new Float64Array(TIERS * TURNS);
  for (let tier: number = 0; tier < TIERS; ++tier)
    for (let turn: number = 0; turn < TURNS; ++turn) {
      const [dx, dy, dz]: AutoMovieVector3Tuple =
        point(CELL * tier - 90, CELL * turn);
      let inverse: number = 0;
      for (let i: number = 0; i < planes.length; i += 3)
        inverse = Math.max(
          inverse,
          dx * planes[i]! + dy * planes[i + 1]! + dz * planes[i + 2]!,
        );
      table[TURNS * tier + turn] = inverse;
    }

  return (direction: AutoMovieVector3Tuple): number => {
    const up: number = Math.asin(Math.min(1, Math.max(-1, direction[1]))) / DEGREE;
    const around: number = Math.atan2(direction[2], direction[0]) / DEGREE;
    const row: number = (up + 90) / CELL;
    const column: number = (around + 360) / CELL;
    const r: number = Math.min(TIERS - 2, Math.floor(row));
    const c: number = Math.floor(column);
    const v: number = row - r;
    const u: number = column - c;
    const low: number = TURNS * r;
    const high: number = low + TURNS;
    const left: number = c % TURNS;
    const right: number = (c + 1) % TURNS;
    return 1 / (
      (1 - v) * ((1 - u) * table[low + left]! + u * table[low + right]!) +
      v * ((1 - u) * table[high + left]! + u * table[high + right]!)
    );
  };
}

/** Unit direction at an elevation and an azimuth from +X toward +Z, degrees. */
function point(elevation: number, azimuth: number): AutoMovieVector3Tuple {
  const level: number = Math.cos(elevation * DEGREE);
  return [
    level * Math.cos(azimuth * DEGREE),
    Math.sin(elevation * DEGREE),
    level * Math.sin(azimuth * DEGREE),
  ];
}

const DEGREE: number = Math.PI / 180;

/** Table cell, degrees. */
const CELL: number = 5;

const TIERS: number = 180 / CELL + 1;

const TURNS: number = 360 / CELL;
