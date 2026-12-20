import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";

/**
 * One projector query's clamp state: the reference its first clamp admitted
 * and what later candidate admissions read.
 */
export interface IJointProjectionClamp {
  /**
   * The projector's props. Their clamp is read live at each call site and is
   * the receiver of a foreign clamp.
   */
  readonly props: Pick<AutoMovieGeometryMotionJointProjection.IProps, "clamp">;

  /**
   * The clamp the query started with.
   */
  readonly initial: IJointClamp;

  /**
   * Whether that clamp is a native skeleton clamp, which never retains or
   * mutates its input.
   */
  readonly nativeInitial: boolean;

  /**
   * Admit one joint through a clamp of the props.
   */
  readonly admit: (
    clamp: IJointClamp,
    joint: IAutoMovieJointPose,
  ) => IAutoMovieJointPose;

  /**
   * First admitted reading; a foreign clamp's output is copied by its four
   * fields.
   */
  readonly reference: IAutoMovieJointPose;
}
