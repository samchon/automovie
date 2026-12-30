import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IRenderMaterialCandidate } from "./IRenderMaterialCandidate";
import type { IRenderMaterialResolution } from "./IRenderMaterialResolution";
import { sameRenderMaterialRecord } from "./sameRenderMaterialRecord";

/**
 * Resolve one material id from every model's declaration of it.
 *
 * Repeating an identical record under the same id is one definition; any
 * structural difference is an ambiguity. Select the least model id directly.
 * Only the conflict message requires every model name in order.
 */
export function resolveRenderMaterialCandidates(
  material: string,
  candidates: readonly IRenderMaterialCandidate[],
): IRenderMaterialResolution {
  if (candidates.length === 0)
    return {
      success: false,
      message: `material "${material}" is absent from the compiled model population.`,
    };
  let first: IRenderMaterialCandidate = candidates[0]!;
  for (let i: number = 1; i < candidates.length; ++i) {
    const candidate: IRenderMaterialCandidate = candidates[i]!;
    if (sameRenderMaterialRecord(candidate.material, first.material)) {
      if (compareCodeUnits(candidate.model, first.model) < 0) first = candidate;
      continue;
    }
    const ordered: IRenderMaterialCandidate[] = [...candidates].sort(
      (left: IRenderMaterialCandidate, right: IRenderMaterialCandidate): number =>
        compareCodeUnits(left.model, right.model),
    );
    return {
      success: false,
      first: ordered[0]!,
      message: `material "${material}" has conflicting definitions in models: ${ordered
        .map((candidate: IRenderMaterialCandidate): string => `"${candidate.model}"`)
        .join(", ")}.`,
    };
  }
  return { success: true, material: first.material };
}
