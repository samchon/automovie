import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import {
  prepareHumanBendStrainSolver,
} from "./prepareHumanBendStrainSolver";

/** Prepare the least-strain bend reader for one live wrist. */
export function prepareHumanBendSolve(
  props: IFixed,
  preparePreset: IHumanBendArmPreset,
): (moment: IMoment) => IAutoMovieVector3 {
  const solve: ReturnType<typeof prepareHumanBendStrainSolver> = prepareHumanBendStrainSolver(
    props,
    preparePreset,
  );
  return (moment: IMoment): IAutoMovieVector3 => solve(moment, false)(moment);
}
