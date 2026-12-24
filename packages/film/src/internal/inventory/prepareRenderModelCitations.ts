import type {
  IAutoMovieConstraintError,
  IAutoMovieModel,
  IAutoMovieRenderSubject,
} from "@automovie/interface";

import type { IRenderModelCitation } from "./IRenderModelCitation";
import { inventoryError } from "./inventoryError";

// Gather every use before measuring a model. A regular placement or a
// disagreement across LODs leaves the shared model without a single tier.
export function prepareRenderModelCitations(
  subject: IAutoMovieRenderSubject, byId: ReadonlyMap<string, IAutoMovieModel>, errors: IAutoMovieConstraintError[],
): Map<string, IRenderModelCitation> {
  const citations: Map<string, IRenderModelCitation> = new Map();
  function cite(
    id: string,
    tier: IRenderModelCitation["tier"],
    path: string,
  ): void {
    const model: IAutoMovieModel | undefined = byId.get(id);
    if (!model) {
      errors.push(
        inventoryError(path, id, "The referenced model is absent.", "coverage"),
      );
      return;
    }
    const prior: IRenderModelCitation | undefined = citations.get(id);
    if (!prior) citations.set(id, { model, tier });
    else if (prior.tier !== tier) prior.tier = null;
  }
  function levels(
    rows: readonly { runtimeModel: string; tier: IRenderModelCitation["tier"] }[],
    path: string,
  ): void {
    if (!rows.length)
      errors.push(inventoryError(path, [], "A compact prototype needs a level of detail.", "coverage"));
    for (const [i, row] of rows.entries())
      cite(row.runtimeModel, row.tier, path + "[" + i + "].runtimeModel");
  }
  for (const [i, node] of subject.scene.nodes.entries())
    cite(node.model, null, `$input.subject.scene.nodes[${i}].model`);
  for (const [i, set] of (subject.instanceSets ?? []).entries()) {
    const path: string = `$input.subject.instanceSets[${i}]`;
    if (!Number.isSafeInteger(set.count) || set.count < 0)
      errors.push(inventoryError(path + ".count", set.count, "Instance count must be a nonnegative safe integer."));
    for (const [j, prototype] of set.prototypes.entries())
      levels(prototype.lod, path + `.prototypes[${j}].lod`);
  }
  for (const [i, formation] of (subject.formations ?? []).entries())
    levels(formation.lod, `$input.subject.formations[${i}].lod`);
  return citations;
}
