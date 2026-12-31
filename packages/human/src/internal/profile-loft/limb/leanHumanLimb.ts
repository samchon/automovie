import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { faceHumanSkins } from "./faceHumanSkins";

/**
 * How far a limb's skin moves onto the trunk's in their band. It takes the
 * trunk's skin wholly where the band begins and not at all where it ends.
 *
 * Under a trunk's skin that lies far outside it the limb stays, for nothing shows there. A limb that stands out goes in however
 * far that is, or a heavy ankle would hang over a heel of the usual breadth.
 *
 * @param gap From the limb's skin out to the trunk's, in millimetres. It is negative where the limb stands out.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function leanHumanLimb(
  { reach: { band }, girdle }: Pick<IHumanLimbTube, "reach" | "girdle">, place: number, gap: number, facing: number,
): number {
  if (!band?.near) return 0;
  const own: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
    0,
    1,
    (place - band.from) / (band.to - band.from),
  );
  // A negative gap has an inward crossing on the way to the bone.
  // Even oblique sections must meet there at the buried end of the band.
  if (gap < 0) return (1 - own) * gap;
  const share: number = gap / (band.near * girdle);
  return (1 -
    own) *
    AutoMovieGeometryMath.exp(-share * share) *
    faceHumanSkins(facing) *
    gap;
}
