import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanBendChain } from "./IHumanBendChain";
import type {
  IHumanBendSearchCandidate,
} from "./IHumanBendSearchCandidate";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import {
  prepareHumanBendLevelSolver,
} from "./prepareHumanBendLevelSolver";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";

/** Place the elbow as close as admitted to shoulder height. */
export function prepareHumanBendLevel(
  props: IFixed,
  preparePreset: IHumanBendArmPreset,
): (moment: IMoment) => IAutoMovieVector3 {
  return prepareHumanBendLevelSolver(
    props,
    preparePreset,
    "level",
    "upper arm",
    (chain: IHumanBendChain): number => chain.shoulder.y,
    () =>
      (candidate: IHumanBendSearchCandidate): number =>
        Math.min(candidate.strain, 10),
  );
}
