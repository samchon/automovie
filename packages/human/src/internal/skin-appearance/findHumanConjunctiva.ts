import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";

/**
 * Find the triangles of the wall behind the lids, which is conjunctiva.
 *
 * A triangle with a corner that only the hollow's own triangles surround lies
 * inside it, whichever way it faces. The owners do not tell the edge, because a
 * cut gives each vertex on it to either side. There the wall faces the middle of
 * the eyeball and turns by a right angle into the lid margin, so a triangle at
 * the edge belongs to the wall up to 45 degrees from that direction.
 *
 * Where the lids stand open past the eyeball, the wall is seen as wet conjunctiva.
 *
 * @param skin The prepared rest generation.
 * @param positions Its flat rest positions, metres.
 * @param corners Three vertices per triangle.
 * @returns One per triangle of the wall, zero for the others.
 */
export function findHumanConjunctiva(
  skin: Pick<IHumanSkinAppearanceSkin, "coordinates" | "owners" | "restBones">,
  positions: ArrayLike<number>,
  corners: ArrayLike<number>,
): Uint8Array {
  const wall: Uint8Array = new Uint8Array(corners.length / 3);
  const eyes: IAutoMovieResolvedBone["worldPosition"][] = skin.restBones
    .filter(({ bone }: IAutoMovieResolvedBone): boolean => HUMAN_JOINT_TABLE.get(bone)?.part === "Eye")
    .map((
      { worldPosition }: IAutoMovieResolvedBone,
    ): IAutoMovieResolvedBone["worldPosition"] => worldPosition);
  const pocket: Uint8Array = Uint8Array.from(
    skin.owners,
    (name: string): number => Number(HUMAN_EYE_POCKET_OWNERS.has(name)),
  );
  const owned = (corner: number): boolean => pocket[skin.coordinates[3 *
    corners[corner]!]!] ===
    1;
  const edge: Uint8Array = new Uint8Array(positions.length / 3);
  for (let t: number = 0; t < wall.length; ++t)
    if (!owned(3 * t) || !owned(3 * t + 1) || !owned(3 * t + 2))
      for (let i: number = 3 * t; i < 3 * t + 3; ++i) edge[corners[i]!] = 1;
  for (let t: number = 0; t < wall.length; ++t) {
    if (!owned(3 * t) && !owned(3 * t + 1) && !owned(3 * t + 2)) continue;
    if (
      edge[corners[3 *
      t]!]! + edge[corners[3 * t +
      1]!]! + edge[corners[3 * t +
      2]!]! <
      3
    ) {
      wall[t] = 1;
      continue;
    }
    // Rotate the winding to one starting corner so roundoff is independent
    // of the order in which the same face was indexed.
    const i = corners[3 * t]!;
    const j = corners[3 * t + 1]!;
    const k = corners[3 * t + 2]!;
    const first = i <= j && i <= k ? 0 : j <= k ? 1 : 2;
    const a = 3 * corners[3 * t + first]!;
    const b = 3 * corners[3 * t + (first + 1) % 3]!;
    const c = 3 * corners[3 * t + (first + 2) % 3]!;
    const [ax, ay, az]: [number, number, number] = [
      positions[a]!,
      positions[a + 1]!,
      positions[a + 2]!,
    ];
    const [ux, uy, uz]: [number, number, number] = [
      positions[b]! - ax,
      positions[b + 1]! - ay,
      positions[b + 2]! - az,
    ];
    const [vx, vy, vz]: [number, number, number] = [
      positions[c]! - ax,
      positions[c + 1]! - ay,
      positions[c + 2]! - az,
    ];
    const [nx, ny, nz]: [number, number, number] = [
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    ];
    // The whole triangle has one orientation. Compare it at its centre.
    const cx = (ax + positions[b]! + positions[c]!) / 3;
    const cy = (ay + positions[b + 1]! + positions[c + 1]!) / 3;
    const cz = (az + positions[b + 2]! + positions[c + 2]!) / 3;
    for (const { x, y, z } of eyes) {
      // Both eyes lie on one line across the head, and a wall faces the one on its own side.
      if (z * cz < 0) continue;
      const [dx, dy, dz]: [number, number, number] = [x - cx, y - cy, z - cz];
      const facing: number = nx * dx + ny * dy + nz * dz;
      // Within 45 degrees the square of the cosine is over a half.
      if (
        facing > 0 &&
        2 * facing * facing > (nx * nx +
        ny * ny +
        nz * nz) * (dx * dx +
        dy * dy +
        dz * dz)
      )
        wall[t] = 1;
    }
  }
  return wall;
}
