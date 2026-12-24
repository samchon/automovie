import type { AutoMovieFacialControlChannel as Channel } from "@automovie/interface";

import { carriageShare } from "../human-layers/carriageShare";
import type { IFaceSource } from "./IFaceSource";

/**
 * Prepare how tense a performer's resting face is at any film second, from 0 to
 * 1; null for one that is never tense. Carriages worn at once add up.
 */
export function prepareTension(
  tensions: readonly IFaceSource.ITension[],
): ((second: number) => number) | null {
  if (!tensions.length) return null;
  return (second) => Math.min(
    1,
    tensions.reduce(
      (sum, window) => sum + window.activation * carriageShare(window, window.blend, second),
      0,
    ),
  );
}

export namespace prepareTension {
  /** The lid tightener and the lip presser, action units 7 and 24 of the Facial Action Coding System. */
  export const CHANNELS: readonly Channel[] =
    ["eyeSquintLeft", "eyeSquintRight", "mouthPressLeft", "mouthPressRight"];
}
