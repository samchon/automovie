import type { StagedFinding } from "../staged-answers/StagedFinding";
import { refuseMeasured } from "./refuseMeasured";

/** Tell what stands against one part of a statement, whose other parts are read all the same. */
export function tellMeasured(
  ...asked: Parameters<typeof refuseMeasured>
): StagedFinding {
  return refuseMeasured(...asked).errors[0]!;
}
