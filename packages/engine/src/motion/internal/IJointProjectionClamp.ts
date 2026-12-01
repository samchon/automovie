import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";
import type { IJointClamp } from "./IJointClamp";

/*
 * One projector query's clamp state: the reference its first clamp admitted
 * and what later candidate admissions read.
 */
export interface IJointProjectionClamp {
  /*
   * The projector's props. Their clamp is read live at each call site and is
   * the receiver of a foreign clamp.
   */
  readonly props: Pick<AutoMovieEngineMotionJointProjection.IProps, "clamp">;

  /*
   * The clamp the query started with.
   */
  readonly initial: IJointClamp;

  /*
   * Whether that clamp is a native skeleton clamp, which never retains or
   * mutates its input.
   */
  readonly nativeInitial: boolean;

  /*
   * The argument list a foreign clamp is applied with; its one entry is
   * overwritten per call.
   */
  readonly args: [IAutoMovieJointPose];

  /*
   * First admitted reading; a foreign clamp's output is copied by its four
   * fields.
   */
  readonly reference: IAutoMovieJointPose;

  /*
   * A native clamp's private candidate record, which later admissions
   * overwrite instead of cloning the reference; undefined for a foreign clamp.
   */
  readonly scratch: IAutoMovieJointPose | undefined;
}
