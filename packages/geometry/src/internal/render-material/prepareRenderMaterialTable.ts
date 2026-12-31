import type { IAutoMovieModel } from "@automovie/interface";

import type { IRenderMaterialCandidate } from "./IRenderMaterialCandidate";
import type { IRenderMaterialResolution } from "./IRenderMaterialResolution";
import { resolveRenderMaterialCandidates } from "./resolveRenderMaterialCandidates";

/**
 * Resolve each requested material once, retaining request order and refusals.
 *
 * Without a selection, index every declared id in declaration order. The
 * optional reader receives each contributing model once in population order
 * so a texture owner can collect its images without a second material scan.
 */
export function prepareRenderMaterialTable(
  models: readonly IAutoMovieModel[],
  requested?: ReadonlySet<string>,
  onModel?: (model: IAutoMovieModel) => void,
): Map<string, IRenderMaterialResolution> {
  const table: Map<string, IRenderMaterialResolution> = new Map();
  if (requested?.size === 0) return table;
  const groups: Map<string, IRenderMaterialCandidate[]> = new Map();
  if (requested !== undefined)
    for (const id of requested) groups.set(id, []);
  for (const model of models) {
    let used: boolean = false;
    for (const material of model.materials) {
      const id: string = material.id;
      let group: IRenderMaterialCandidate[] | undefined = groups.get(id);
      if (group === undefined) {
        if (requested !== undefined) continue;
        group = [];
        groups.set(id, group);
      }
      group.push({ model: model.id, material });
      used = true;
    }
    if (used) onModel?.(model);
  }
  for (const [id, group] of groups)
    table.set(id, resolveRenderMaterialCandidates(id, group));
  return table;
}
