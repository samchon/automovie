import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IRenderMaterialCandidate } from "./IRenderMaterialCandidate";
import type { IRenderMaterialResolution } from "./IRenderMaterialResolution";
import { sameRenderMaterialRecord } from "./sameRenderMaterialRecord";

/**
 * Resolve one material id from every model's declaration of it.
 *
 * Repeating an identical record under the same id is one definition; any
 * structural difference is an ambiguity. Candidates are ordered by model id,
 * so neither declaration order nor property order changes the result or the
 * message.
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
  const ordered: IRenderMaterialCandidate[] = [...candidates].sort(
    (left: IRenderMaterialCandidate, right: IRenderMaterialCandidate): number =>
      compareCodeUnits(left.model, right.model),
  );
  const first: IRenderMaterialCandidate = ordered[0]!;
  if (
    ordered
      .slice(1)
      .some(
        (candidate: IRenderMaterialCandidate): boolean =>
          !sameRenderMaterialRecord(candidate.material, first.material),
      )
  )
    return {
      success: false,
      message: `material "${material}" has conflicting definitions in models: ${ordered
        .map((candidate: IRenderMaterialCandidate): string => `"${candidate.model}"`)
        .join(", ")}.`,
    };
  return { success: true, material: first.material };
}
