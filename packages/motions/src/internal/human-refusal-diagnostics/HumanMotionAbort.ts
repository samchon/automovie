import type { IAutoMovieMotionError } from "@automovie/interface";

import type { HUMAN_MOTION_ABORT } from "./HUMAN_MOTION_ABORT";
import type { IHumanMotionAbortFinding } from "./IHumanMotionAbortFinding";
import type { IHumanMotionAbortPlace } from "./IHumanMotionAbortPlace";

/** Private transport while unwinding a preparation with no usable stage value. */
export interface HumanMotionAbort extends IAutoMovieMotionError {
  readonly [HUMAN_MOTION_ABORT]: true;
  readonly structural: boolean;
  readonly findings?: readonly IHumanMotionAbortFinding[];
  readonly name: string;
  readonly message: string;
  toString(): string;
  locate(where: IHumanMotionAbortPlace): HumanMotionAbort;
}
