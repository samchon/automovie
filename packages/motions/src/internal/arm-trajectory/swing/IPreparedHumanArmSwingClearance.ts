import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "../../../posture/internal/HumanArmSwingAngles";
import type {
  HumanArmSwingBaseline as Baseline,
} from "./HumanArmSwingBaseline";
import type { HumanArmSwingEntered } from "../../../posture/internal/HumanArmSwingEntered";

export interface IPreparedHumanArmSwingClearance {
  baseline(entered?: HumanArmSwingEntered): readonly Baseline[];
  write(
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
    maxima?: Readonly<Record<AutoMovieHumanSide, number>>,
    hinted?: HumanArmSwingAngles,
    held?: readonly Baseline[],
    entered?: HumanArmSwingEntered,
    at?: number,
  ): IAutoMovieMotionHumanPosture;
}
