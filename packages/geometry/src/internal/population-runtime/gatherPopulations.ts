import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import type { TellPopulation } from "./TellPopulation";

/** Answer with the value beside its findings, each of them once. */
export function gatherPopulations<Value>(
  run: (tell: TellPopulation) => Value,
): IAutoMovieResult<Value, IAutoMovieConstraintError, Value> {
  const issues: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  const told: Set<string> = new Set();
  const value: Value = run((finding): void => {
    const path: string = `$input.${finding.path}`;
    // Populations that share an input meet the same fault of it.
    const key: string = `${path}\n${finding.message}`;
    if (told.has(key)) return;
    told.add(key);
    issues.push(finding.kind, path, finding.message, finding.value);
  });
  const found = issues.toValidation();
  return found.success ? { success: true, value } : { ...found, value };
}
