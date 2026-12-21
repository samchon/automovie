import type {
  AutoMovieExportFeature,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
} from "@automovie/interface";

import type { IExportPolicy } from "./IExportPolicy";
import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/** Compile request-only permissions once before acquiring any live input. */
export function prepareExportPolicy(
  options: IAutoMovieExportOptions,
  errors: IAutoMovieExportError[],
): IExportPolicy {
  const required: Map<string, string> = indexExportRecords(
    options.required,
    (feature: string): string => feature,
    "required",
    errors,
  );
  indexExportRecords(
    options.target.extensions,
    (id: string): string => id,
    "target.extensions",
    errors,
  );
  const budgets: Map<string, IAutoMovieExportOptions.IBudget> = indexExportRecords(
    options.budgets,
    (budget: IAutoMovieExportOptions.IBudget): string =>
      JSON.stringify([budget.feature, budget.metric]),
    "budgets",
    errors,
  );
  const grants: Map<string, IAutoMovieExportOptions.IGrant> = indexExportRecords(
    options.allow,
    (grant: IAutoMovieExportOptions.IGrant): string =>
      JSON.stringify([grant.feature, grant.loss, grant.source]),
    "allow",
    errors,
  );
  const grouped: Map<AutoMovieExportFeature, IAutoMovieExportOptions.IBudget[]> = new Map();
  for (const [index, budget] of options.budgets.entries()) {
    const validMaximum: boolean = budget.maximum >= 0 && budget.maximum < Infinity;
    if (!validMaximum)
      errors.push(exportError("policy", `budgets[${index}].maximum`, budget.maximum,
        "A finite nonnegative absolute error", "The threshold is invalid.",
        "Specify a maximum in the declared metric's unit."));
  }
  for (const budget of budgets.values()) {
    const group: IAutoMovieExportOptions.IBudget[] | undefined = grouped.get(
      budget.feature,
    );
    if (group === undefined) grouped.set(budget.feature, [budget]);
    else group.push(budget);
  }
  for (const [index, grant] of options.allow.entries())
    if (grant.loss === "unsupported" && required.has(grant.feature))
      errors.push(exportError("policy", `allow[${index}]`, grant.feature,
        "A required feature cannot be omitted.", "The omission grant contradicts a requirement.",
        "Remove the omission grant or change the delivery requirement."));
  return { budgets: grouped, grants };
}
