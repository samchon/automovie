import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IStrokeKey } from "../body-kinematics/prepare-human-grasp-search/IStrokeKey";
import type { GRASP_TRIAL } from "./GRASP_TRIAL";

/** A fixed receiving site also constrains spin about the tool axis. */
export interface IGraspDemand extends IAutoMovieMotionHumanActionLaw.IDemand {
  /** Maximum hand-frame rotation error in degrees. */
  attitude?: number;

  /** A preview's scalar reading for the same unchanged hand goal. */
  [GRASP_TRIAL]?(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): IStrokeKey | undefined;
}
