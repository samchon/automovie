import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { traceHumanLidRing } from "../eye-rig/traceHumanLidRing";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";

/**
 * Trace the back edges of both lids of each eye on a rest skin.
 *
 * @param skin The prepared rest generation. Without drawn lids it has no edges.
 * @param positions Its flat rest positions, metres.
 * @returns Both edges by the side of the eye, minus one on the left and one on the right.
 */
export function traceHumanLidEdges(
  { coordinates, owners }: Pick<IHumanSkinAppearanceSkin, "coordinates" | "owners">,
  positions: ArrayLike<number>,
): ReadonlyMap<number, readonly (readonly AutoMovieVector3Tuple[])[]> {
  return new Map([...traceHumanLidRing({ positions, coordinates, owners })].map(([side, paths]): [number, readonly (readonly AutoMovieVector3Tuple[])[]] =>
    [side, paths.map((path: readonly number[]): AutoMovieVector3Tuple[] =>
      path.map((v: number): AutoMovieVector3Tuple => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]))]));
}
