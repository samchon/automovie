import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";

/**
 * Trace the back edges of both lids of each eye on a rest skin.
 *
 * @param skin The prepared rest generation. Without lid stations it has no edges.
 * @param positions Its flat rest positions, metres.
 * @param indices Its triangles.
 * @returns Both edges by the side of the eye, minus one on the left and one on the right.
 */
export function traceHumanLidEdges(
  skin: Pick<IHumanSkinAppearanceSkin, "coordinates" | "lidMargins" | "owners">,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): ReadonlyMap<number, readonly (readonly AutoMovieVector3Tuple[])[]> {
  if (skin.lidMargins === undefined) return new Map();
  const { margins }: ReturnType<typeof deriveHumanLidMargins> = deriveHumanLidMargins(
    { positions, indices, coordinates: skin.coordinates, owners: skin.owners }, skin.lidMargins,
  );
  return new Map([...margins].map(([side, paths]): [number, readonly (readonly AutoMovieVector3Tuple[])[]] =>
    [side, paths.map((path: readonly number[]): AutoMovieVector3Tuple[] =>
      path.map((v: number): AutoMovieVector3Tuple => [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!]))]));
}
