import type {
  AutoMovieHumanLimb,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import type { IStage } from "./IStage";

/**
 * The stage after a limb is fitted.
 */
export function advance(
  at: IStage,
  limb: AutoMovieHumanLimb,
  fitted: IAutoMovieSeededChainFit,
): IStage {
  return {
    pose: fitted.pose,
    seeds: { ...at.seeds, [limb]: fitted.seed },
    values: { ...at.values, [limb]: fitted.value },
    placed:
      limb === "leftArm"
        ? [...at.placed, "left"]
        : limb === "rightArm"
          ? [...at.placed, "right"]
          : at.placed,
  };
}
