import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanHairEar } from "./IHumanHairEar";
import type { IHumanHairlineSkin } from "./IHumanHairlineSkin";

/**
 * Read the two ears of a head as points a few millimetres apart.
 *
 * @param skin Rest skin, +X forward and +Y up.
 * @param centre Middle of the head, figure metres.
 * @returns The left ear and the right one, the ones that the head has.
 */
export function listHumanHairEars(
  skin: Pick<IHumanHairlineSkin, "bodyMesh" | "coordinates" | "owners">,
  centre: AutoMovieVector3Tuple,
): IHumanHairEar[] {
  const { positions }: ReturnType<typeof viewPreparedMesh> = viewPreparedMesh(skin.bodyMesh);
  const owned: readonly boolean[] = skin.owners.map((owner: string): boolean => HUMAN_EAR_OWNERS.has(owner));
  const sides: readonly Map<string, AutoMovieVector3Tuple>[] = [new Map(), new Map()];
  for (let at: number = 0; at < positions.length; at += 3) {
    if (!owned[skin.coordinates[at]!]) continue;
    const point: AutoMovieVector3Tuple =
      [positions[at]! - centre[0], positions[at + 1]! - centre[1], positions[at + 2]! - centre[2]];
    const cell: string = point.map((value: number): number => Math.floor(value / SPACING)).join();
    const side: Map<string, AutoMovieVector3Tuple> = sides[point[2] < 0 ? 0 : 1]!;
    if (!side.has(cell)) side.set(cell, point);
  }
  return sides.filter(({ size }: Map<string, AutoMovieVector3Tuple>): boolean => size > 0)
    .map((side: Map<string, AutoMovieVector3Tuple>): IHumanHairEar => {
      const points: AutoMovieVector3Tuple[] = [...side.values()];
      return {
        points: Float64Array.from(points.flat()),
        height: points.reduce((sum: number, [, y]: AutoMovieVector3Tuple): number => sum + y, 0) / points.length,
        top: Math.max(...points.map(([, y]: AutoMovieVector3Tuple): number => y)),
        middle: points.reduce((sum: number, [x]: AutoMovieVector3Tuple): number => sum + x, 0) / points.length,
      };
    });
}

/** One point stands for this much of the ear, a fifth of the comb's reach round it, metres. */
const SPACING: number = 0.005;
