import type { IPreparedHeelGripFailure } from "./IPreparedHeelGripFailure";
import type { IPreparedHeelGripSuccess } from "./IPreparedHeelGripSuccess";

/** Prepared local heel-counter grip outcome for one footwear side. */
export type IPreparedHeelGrip =
  | IPreparedHeelGripSuccess
  | IPreparedHeelGripFailure;
