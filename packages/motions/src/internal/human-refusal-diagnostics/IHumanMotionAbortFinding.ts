import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanMotionAbort } from "./HumanMotionAbort";

/** An independent law finding with its displayed witness, when known. */
export interface IHumanMotionAbortFinding {
  readonly refusal: HumanMotionAbort;
  readonly time?: number;
  readonly point?: IAutoMovieVector3;
}
