import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";
import { STAND_SWAY_FREQUENCY } from "./STAND_SWAY_FREQUENCY";
import { prepareSwayStand } from "./prepareSwayStand";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Bind the indexed sway streams before the hold duration is known. */
export function prepareStandDisplacement(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
  side: AutoMovieHumanSide,
): (duration: number) => (t: number) => IAutoMovieVector3 {
  const across: IAutoMovieRandom = context.random("swayX");
  const along: IAutoMovieRandom = context.random("swayZ");
  const displace: (across: number, along: number) => IAutoMovieVector3 =
    requireHumanValidation(prepareSwayStand(context, stand, side));
  return (duration: number) => {
    const x: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        across,
        duration,
        STAND_SWAY_FREQUENCY,
      );
    const z: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        along,
        duration,
        STAND_SWAY_FREQUENCY,
      );
    return (t: number): IAutoMovieVector3 => {
      const ratio: number = t / duration;
      return displace(x(ratio), z(ratio));
    };
  };
}
