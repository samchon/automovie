import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";

/**
 * A pose being built.
 */
export interface IBuilt {
  /** The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /** The goals solved on it. */
  closed: readonly IPreparedPostureClosed[];

  /** The overlays' open contacts. */
  contacts: IAutoMovieMotionHumanPosture["limbs"];

  /** Its fits. */
  fits: IAutoMovieMotionHumanComposed.IFits;
}
