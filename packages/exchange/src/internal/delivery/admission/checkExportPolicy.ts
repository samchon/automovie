import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
} from "@automovie/interface";

import { exportError } from "./exportError";
import type { IExportPolicy } from "./IExportPolicy";

/** Check scoped grants and independent evidence before accepting a conversion. */
export function checkExportPolicy(
  policy: IExportPolicy,
  outcomes: readonly IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  localTracks: boolean = false,
): void {
  const { budgets, grants } = policy;
  for (const outcome of outcomes) {
    const { feature, status, source, evidence, destination } = outcome;
    const path: string = JSON.stringify(source);
    if ((destination === null) !== (status === "unsupported") || evidence.length === 0)
      errors.push(exportError("policy", path, feature,
        "A destination for every represented feature and explicit evidence for all outcomes",
        "The conversion decision is incomplete.", "Supply the planned address and evidence."));
    if (status !== "preserved"
      && !grants.has(JSON.stringify([feature, status, source]))
      && !grants.has(JSON.stringify([feature, status, null])))
      errors.push(exportError("loss", path, feature, "An explicit " + status + " grant",
        "This delivery would change a feature without permission.",
        "Preserve the feature or authorize this loss for this source."));
    const seen: Map<string | null, (typeof evidence)[number] | null> = new Map();
    for (const entry of evidence) {
      if (seen.has(entry.metric) || (entry.type === "measured" && (
        !(0 <= entry.maximum && entry.maximum <= Number.MAX_VALUE) || entry.witness.length === 0
        || (entry.bound !== null && !(entry.maximum <= entry.bound && entry.bound <= Number.MAX_VALUE))
      ))) {
        errors.push(exportError("policy", path, entry.metric,
          "A unique residual with a consistent witness and bound",
          "The evidence conflicts with itself.", "Recompute evidence over the same domain."));
        seen.set(entry.metric, null);
      } else seen.set(entry.metric, entry);
    }
    for (const budget of budgets.get(feature) ?? []) {
      // Only the writer's own per-property animation findings have a
      // single applicable unit. Provider findings must still prove every
      // requested metric, even when they were reported under the same feature.
      if (localTracks && feature === "animation" && evidence.length === 1
        && evidence[0]!.type === "measured" && budget.metric !== evidence[0]!.metric
        && (budget.metric === "position-m" || budget.metric === "angle-rad"
          || budget.metric === "scale" || budget.metric === "weight" || budget.metric === "linear-rgb"
          || budget.metric === "intensity-cd" || budget.metric === "illuminance-lux")) continue;
      const metric: (typeof evidence)[number] | null | undefined = seen.get(budget.metric);
      if (metric === null) continue;
      const value: number | null = metric?.type !== "measured"
        ? null
        : budget.coverage === "continuous" ? metric.bound : metric.maximum;
      if (value === null || !(value <= budget.maximum) || status === "unsupported")
        errors.push(exportError("loss", path, value,
          `${budget.coverage} ${budget.metric} at most ${budget.maximum}`,
          "The delivery does not establish the required error bound.",
          "Provide adequate evidence or preserve the original representation."));
    }
  }
}
