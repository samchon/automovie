import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingRemedy } from "./IReadingRemedy";
import { clampNumber } from "./clampNumber";
import { listRemedies } from "./listRemedies";

/** List what can be done about a fault of a staging: first the nearest number, then what holds the fault. */
export function listStagingRemedies(
  text: object,
  finding: IReadingFinding,
): readonly IReadingRemedy[] {
  return [clampNumber(text, finding) ?? [], listRemedies(text, finding.segments)].flat();
}
