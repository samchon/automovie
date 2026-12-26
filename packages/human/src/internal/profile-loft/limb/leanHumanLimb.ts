import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { faceHumanSkins } from "./faceHumanSkins";

/**
 * How far a limb's skin moves onto the trunk's in their band. It takes the
 * trunk's skin wholly where the band begins and not at all where it ends.
 *
 * @param gap From the limb's skin to the trunk's, in millimetres.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function leanHumanLimb(
  { reach: { band }, girdle }: Pick<IHumanLimbTube, "reach" | "girdle">, place: number, gap: number, facing: number,
): number {
  if (!band?.near) return 0;
  const own: number = U.smoothstepBetween(0, 1, (place - band.from) / (band.to - band.from));
  const share: number = gap / (band.near * girdle);
  return (1 - own) * AutoMovieGeometryMath.exp(-share * share) * faceHumanSkins(facing) * gap;
}
