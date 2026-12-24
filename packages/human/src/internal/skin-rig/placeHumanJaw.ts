import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";
import { deriveHumanJawRig } from "./deriveHumanJawRig";
import { deriveRegisteredHumanJaw } from "./deriveRegisteredHumanJaw";

/**
 * Place the jaw of one person: by the person's own registration, or by the jaw's
 * law between the eyes and the lower incisors. The law also serves a person
 * whose registered closed and open jaw form no hinge.
 *
 * @param mouth Teeth of the person, in the skin's space: millimetres, +X forward, +Y up, +Z right.
 * @param right Centre of the right eye in the same space.
 * @param left Centre of the left eye. Without it the right eye stands for both.
 * @param pivot The jaw's station of the bind, in metres.
 * @param notes Takes what the jaw does not show as it was registered.
 */
export function placeHumanJaw(
  mouth: Pick<IAutoMovieHumanOralAnatomy, "teeth">,
  right: AutoMovieVector3Tuple,
  left: AutoMovieVector3Tuple | undefined,
  registration: IAutoMovieHumanPreparedSkinJaw.IRegistration | undefined,
  pivot: AutoMovieVector3Tuple | undefined,
  notes: IAutoMovieConstructionDiagnostic[],
): IHumanJawRig {
  if (registration) try {
    return deriveRegisteredHumanJaw(mouth, registration, pivot, notes);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    notes.push({
      node: "jaw",
      contract: "the registered jaw",
      detail: `${error.message} The jaw is drawn by the jaw's law.`,
    });
  }
  const middle: AutoMovieVector3Tuple = left
    ? [(right[0] + left[0]) / 2, (right[1] + left[1]) / 2, 0]
    : right;
  return deriveHumanJawRig(middle, mouth, undefined, pivot, notes);
}
