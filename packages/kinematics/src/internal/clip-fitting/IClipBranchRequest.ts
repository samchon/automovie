import type { IAutoMovieRigRange } from "@automovie/interface";

import type { IClipAngles } from "./IClipAngles";

/** The turning coordinates of one joint over a whole recording. */
export interface IClipBranchRequest {
  /** Number of seconds. */
  readonly count: number;

  /** Degrees of the compared pose. */
  readonly start: readonly number[];

  /** The range of each coordinate, infinite where the rig states none. */
  readonly ranges: readonly IAutoMovieRigRange[];

  /** Whether an angle and the same one after a full turn are one attitude. */
  readonly winds: readonly boolean[];

  /** The solutions at a second, `before` where the attitude leaves a coordinate open. */
  readonly solve: (
    second: number,
    before: readonly number[],
  ) => readonly IClipAngles[];
}
