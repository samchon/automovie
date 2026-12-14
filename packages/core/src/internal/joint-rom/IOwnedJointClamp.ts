import type { IAutoMovieJointConstraint } from "@automovie/interface";

import type { IClamp } from "./IClamp";

/** The authored constraint attached to the clamp that uses it. */
export interface IOwnedJointClamp {
  readonly producer: IClamp;
  readonly constraint: IAutoMovieJointConstraint | null | undefined;
}
