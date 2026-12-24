import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveRegisteredHumanJaw } from "./deriveRegisteredHumanJaw";

/**
 * Place the jaw of one person: by the person's own registration, or by the jaw's
 * law between the eyes and the lower incisors.
 *
 * @param mouth Teeth of the person, in the skin's space: millimetres, +X forward, +Y up, +Z right.
 * @param right Centre of the right eye in the same space.
 * @param left Centre of the left eye. Without it the right eye stands for both.
 * @param pivot The jaw's station of the bind, in metres.
 */
export function placeHumanJaw(
  mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth">,
  right: AutoMovieVector3Tuple,
  left: AutoMovieVector3Tuple | undefined,
  registration: IAutoMovieHumanPreparedSkinJaw.IRegistration | undefined,
  pivot: AutoMovieVector3Tuple | undefined,
): IHumanJawRig {
  if (registration) return deriveRegisteredHumanJaw(mouth, registration, pivot);
  const middle: AutoMovieVector3Tuple = left ? [(right[0] + left[0]) / 2, (right[1] + left[1]) / 2, 0] : right;
  return deriveHumanJawRig(middle, mouth, undefined, pivot);
}
