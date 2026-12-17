import type {
  AutoMovieQuadrupedLimb,
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

import { EQUINE_LIMB_LINKS } from "./EQUINE_LIMB_LINKS";
import { declareEquineAct } from "./declareEquineAct";
import { turnEquineLimb } from "./turnEquineLimb";

/** State a stand on three hooves with the fourth limb folded through the hold. */
export function declareEquineFold(
  props: IAutoMovieMotionEquine.IPhases,
  limb: AutoMovieQuadrupedLimb,
  fold: readonly [number, number, number, number],
): IAutoMovieMotionMovementLeggedPose {
  const key: Omit<IAutoMovieMotionLegged.IPoseKey, "time"> = {
    posture: "stand",
    planted: (Object.keys(EQUINE_LIMB_LINKS) as AutoMovieQuadrupedLimb[]).filter(
      (other: AutoMovieQuadrupedLimb): boolean => other !== limb,
    ),
    turns: turnEquineLimb(limb, fold),
    stop: true,
  };
  return declareEquineAct(props, [
    { ...key, share: 0 },
    { ...key, share: 1 },
  ]);
}
