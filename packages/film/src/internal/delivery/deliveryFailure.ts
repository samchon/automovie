import { refuse } from "../diagnostics/refuse";

export function deliveryFailure(reason: string, path: readonly (string | number)[] = ["delivery"]): ReturnType<typeof refuse> {
  return refuse("film.delivery", "delivery", path, null, "One reproducible transfer within the declared budgets",
    reason, "Check the acquired revision, channel bindings, resource paths, sample limits and conversion budgets.");
}
