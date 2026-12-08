import type { IAutoMovieMotionHumanSlipRing } from "@automovie/interface";

import type { IFinger } from "./IFinger";

/**
 * The finger a hand is given the ring on.
 */
export function fingerOf(
  left: boolean,
  finger: IAutoMovieMotionHumanSlipRing.Finger,
): IFinger {
  switch (finger) {
    case "index":
      return left
        ? { base: "leftIndexProximal", tip: "indexTipLeft" }
        : { base: "rightIndexProximal", tip: "indexTipRight" };
    case "middle":
      return left
        ? { base: "leftMiddleProximal", tip: "middleTipLeft" }
        : { base: "rightMiddleProximal", tip: "middleTipRight" };
    case "ring":
      return left
        ? { base: "leftRingProximal", tip: "ringTipLeft" }
        : { base: "rightRingProximal", tip: "ringTipRight" };
    case "little":
      return left
        ? { base: "leftLittleProximal", tip: "littleTipLeft" }
        : { base: "rightLittleProximal", tip: "littleTipRight" };
  }
}
