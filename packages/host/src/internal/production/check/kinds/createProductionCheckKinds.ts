import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { createCaptureCheck } from "./createCaptureCheck";
import { createDeliveryCheck } from "./createDeliveryCheck";
import { MEASURE_CHECK } from "./MEASURE_CHECK";
import { REVIEW_CHECK } from "./REVIEW_CHECK";
import { VALIDATE_CHECK } from "./VALIDATE_CHECK";

/**
 * List the check kinds that every production has without exporting any. The
 * list serves one run, whose checks share the records they read.
 */
export function createProductionCheckKinds(): readonly AutoMovieHostProduction.ICheckKind[] {
  return [
    MEASURE_CHECK,
    VALIDATE_CHECK,
    createCaptureCheck(),
    createDeliveryCheck(),
    REVIEW_CHECK,
  ];
}
