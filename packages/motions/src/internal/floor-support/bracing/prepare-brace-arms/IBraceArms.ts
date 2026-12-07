import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type {
  prepareBraceHandTargets,
} from "../../../body-kinematics/prepareBraceHandTargets";
import type { BodyAt as BraceBodyBodyAt } from "../brace-body/BodyAt";

/** The fixed stages of a brace's arm trajectory. */
export interface IBraceArms {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /** The end and set key on the action's clock. */
  end: number;
  set: number;

  /** The posture before and the targets for the arm fit. */
  bodyAt: BraceBodyBodyAt;
  requests: ReturnType<typeof prepareBraceHandTargets>;
}
