import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJoiningCore } from "./IJoiningCore";

/** The fingers of a hand joined with those of another. */
export interface IJoiningClosure {
  readonly closed: readonly IAutoMovieJointPose[];
  /** The same digits before they close, with room for those of the other hand. */
  readonly open: readonly IAutoMovieJointPose[];
  /** Metres from the digits to the other hand, negative inside. */
  readonly gap: number;
  /** Where the segments of the closed digits lie. */
  readonly cores: readonly IJoiningCore[];
}
