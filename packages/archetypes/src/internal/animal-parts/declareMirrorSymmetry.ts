import type { IAutoMovieRigSymmetry } from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";

/**
 * Declare an explicit sagittal-plane (`X = 0`) mirror symmetry over paired left/right names.
 */
export function declareMirrorSymmetry(
  pairs: readonly (readonly [left: string, right: string])[],
  invertedJoints: readonly string[] = [],
  offsets: Readonly<Record<string, number>> = {},
): IAutoMovieRigSymmetry {
  return {
    ...sidesAlike(pairs, "x", invertedJoints.map((of) => ({ of })), offsets)[0]!,
    id: "mirror",
  };
}
