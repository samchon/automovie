import type {
  AutoMovieHumanoidBone,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import { axialIsometry } from "./axialIsometry";
import { isAxial } from "./isAxial";

/**
 * Height above the model's origin at which one part rides, or `null` off-axis.
 *
 * A part rides a bone, or the model's origin when it rides no bone at all, and
 * then its own transform moves it again. Either step can take it off the axis
 * this gate measures about, and a part it cannot place is a part it does not
 * measure.
 */
export function axialPartHeight(
  part: IAutoMovieModelPart,
  heights: ReadonlyMap<AutoMovieHumanoidBone, number>,
): number | null {
  const bone: number | undefined =
    part.attachedBone === null ? 0 : heights.get(part.attachedBone);
  if (bone === undefined) return null;
  const local: IAutoMovieTransform | null = part.transform;
  if (local === null) return bone;
  return isAxial(local.translation) && axialIsometry(local.rotation)
    ? bone + local.translation.y
    : null;
}
