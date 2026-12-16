import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedSupportBinding,
} from "@automovie/interface";

import type { LeggedCarriage } from "../../nonhuman-locomotion/LeggedCarriage";
import type { ILeggedTimingGeneration } from "./ILeggedTimingGeneration";

/** One movement slot, retaining the two generations required for reuse. */
export interface ILeggedSupportGeneration {
  readonly timing: ILeggedTimingGeneration;
  readonly binding: IAutoMovieMotionLeggedSupportBinding;
  /** Available only when the fit reached its terrain input and used no live ground. */
  readonly carriage: LeggedCarriage<string> | undefined;
  readonly result: IAutoMovieMotionLegged.IMoveResult<string, string, string>;
}
