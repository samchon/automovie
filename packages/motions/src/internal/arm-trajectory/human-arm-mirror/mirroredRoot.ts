import type { IAutoMoviePose } from "@automovie/interface";

import { flip as humanArmMirrorFlip } from "./flip";
import { turn as humanArmMirrorTurn } from "./turn";

/**
 * A pose root's mirror image: its translation reflected and its rotation
 * turned, or no root for none.
 */
export function mirroredRoot(
  root: IAutoMoviePose["root"],
): IAutoMoviePose["root"] {
  return root === null
    ? null
    : {
        ...root,
        translation: humanArmMirrorFlip(root.translation),
        rotation: humanArmMirrorTurn(root.rotation),
      };
}
