import type { IHumanLimbTube } from "./IHumanLimbTube";
import { faceHumanSkins } from "./faceHumanSkins";
import { smoothHumanShare } from "./smoothHumanShare";

/**
 * How far a limb's skin moves onto the trunk's in their band. It takes the
 * trunk's skin wholly where the band begins and not at all where it ends.
 *
 * @param gap From the limb's skin to the trunk's, in millimetres.
 * @param facing Cosine between the ways out of the limb and the trunk.
 */
export function leanHumanLimb(
  { reach: { band, near }, girdle }: Pick<IHumanLimbTube, "reach" | "girdle">, place: number, gap: number, facing: number,
): number {
  if (!band) return 0;
  const own: number = smoothHumanShare(
    (place - band.from) / (band.to - band.from),
  );
  return (1 -
    own) *
    Math.exp(-((gap / (near * girdle)) ** 2)) *
    faceHumanSkins(facing) *
    gap;
}
