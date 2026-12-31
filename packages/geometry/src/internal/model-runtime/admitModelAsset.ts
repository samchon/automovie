import type {
  IAutoMovieConstraintError,
  IAutoMovieModel,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { findingSegments } from "../family/findingSegments";
import { validateModel } from "../model-validation/validateModel";
import type { ModelIssues } from "./ModelIssues";

/** Preserve authored array slots and avoid retaining the supplied asset in diagnostics. */
export function admitModelAsset(
  model: IAutoMovieModel,
  issues: ModelIssues,
): void {
  const report: ReturnType<typeof validateModel> = validateModel({ model });
  for (const warning of report.warnings ?? []) add(warning);
  if (!report.success) {
    for (const error of report.errors) add(error);
    // Keep building an inspection record when parts exist; only an empty model has nothing to inspect.
    if (model.parts.length === 0) throw issues;
  }

  function add(item: IAutoMovieConstraintError): void {
    const segments: (string | number)[] = [
      "source",
      "model",
      ...findingSegments(item.path),
    ];
    const result = familyFinding(
      "model.supplied",
      item.kind === "type"
        ? "reference"
        : item.kind === "topology"
          ? "closure"
          : "range",
      segments,
      null,
      item.reason,
      item.fix,
      item.expected,
    );
    if (item.severity === "warning")
      issues.warnings.push({ ...result, severity: item.severity });
    else issues.errors.push(result);
  }
}
