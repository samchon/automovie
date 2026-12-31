import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { HUMAN_LID_OWNERS } from "../eye-rig/HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "../eye-rig/HUMAN_LID_RING";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";

/**
 * Share of the skin's pores, lines and grain at every vertex of a rest skin.
 *
 * It is whole off the lids. The skin of a lid is the thinnest of the body and shows no pores,
 * and a closing lid unfolds what rests folded, which would draw the grain out into stripes. So
 * the grain fades over the turn of a lid from the skin around it to the front edge of the
 * margin, and the lining has none.
 *
 * @param skin Charts of the rest skin, which tell the lids and the place on them.
 */
export function weighHumanLidGrain(
  { coordinates, owners }: Pick<IHumanSkinAppearanceSkin, "coordinates" | "owners">,
): Float32Array {
  const drawn: readonly boolean[] = owners.map((name: string): boolean =>
    HUMAN_LID_OWNERS.has(name),
  );
  return Float32Array.from({ length: coordinates.length / 3 }, (
    _: unknown,
    v: number,
  ): number => {
    if (!drawn[coordinates[3 * v]!]) return 1;
    // The second half of the turn lies inside the lid.
    const turn: number = coordinates[3 * v + 2]! / (2 * Math.PI);
    return turn > 0.5 ? 0 : AutoMovieGeometryUnitStepOperations.smoothstepBetween(HUMAN_LID_RING.front, 0.5, turn);
  });
}
