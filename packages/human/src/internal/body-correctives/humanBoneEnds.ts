import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IBoneEnd } from "./IBoneEnd";

/**
 * State the bone ends that the hinges of a person bare.
 *
 * The thighbone ends in two condyles side by side. In women they are 65 to 70 mm broad together,
 * of which the medial one takes 23.7, the notch 21.0 and the lateral one 25.3 mm
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC7237262/,
 * https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12234819/). The kneecap sinks into the notch as
 * the knee bends, so the end is flat across.
 *
 * The breadth of the knee is taken with the knee bent and the soft parts pressed, and so is that
 * of the bared end. The straight knee is broader by the flesh beside the bone.
 *
 * An elbow has no such end: the point of the ulna rides there at every bend.
 *
 * `square`, `reach` and `bared`: ESTIMATE. An exponent of 4 keeps nine tenths of the breadth as
 * far behind the tip as a fifth of the depth.
 *
 * @param measures The person's measures, millimetres.
 */
export function humanBoneEnds(
  { kneeBreadth }: Pick<IAutoMovieHumanBodyMeasures, "kneeBreadth">,
): readonly IBoneEnd[] {
  if (kneeBreadth === undefined) return [];
  return (["left", "right"] as const).map(
    (side): IBoneEnd => ({
      bone: `${side}LowerLeg`,
      breadth: kneeBreadth / 1000,
      square: 4,
      reach: [0.3, 2.1],
      bared: [20, 90],
    }),
  );
}
