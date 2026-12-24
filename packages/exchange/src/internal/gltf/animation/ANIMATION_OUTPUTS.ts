import type { IAutoMovieNodeChannel } from "@automovie/interface";

import type { IAnimationOutput } from "./IAnimationOutput";

/**
 * Output storage of each animated node property.
 *
 * @reference Khronos glTF 2.0 specification, section 3.11 "Animations".
 */
export const ANIMATION_OUTPUTS: Readonly<
  Record<IAutoMovieNodeChannel["path"], IAnimationOutput>
> = {
  translation: { type: "VEC3", normalized: false },
  rotation: { type: "VEC4", normalized: true },
  scale: { type: "VEC3", normalized: false },
  weights: { type: "SCALAR", normalized: true },
};
