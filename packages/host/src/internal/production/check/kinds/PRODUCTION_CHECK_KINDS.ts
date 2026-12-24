import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { CAPTURE_CHECK } from "./CAPTURE_CHECK";
import { DELIVERY_CHECK } from "./DELIVERY_CHECK";
import { MEASURE_CHECK } from "./MEASURE_CHECK";
import { REVIEW_CHECK } from "./REVIEW_CHECK";
import { VALIDATE_CHECK } from "./VALIDATE_CHECK";

/** The check kinds that every production has without exporting any. */
export const PRODUCTION_CHECK_KINDS: readonly AutoMovieHostProduction.ICheckKind[] =
  [MEASURE_CHECK, VALIDATE_CHECK, CAPTURE_CHECK, DELIVERY_CHECK, REVIEW_CHECK];
