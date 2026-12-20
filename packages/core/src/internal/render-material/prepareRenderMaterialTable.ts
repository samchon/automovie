import { AutoMovieGeometryRenderMaterialOperations } from "@automovie/geometry";
import type { IAutoMovieModel } from "@automovie/interface";

type IRenderMaterialCandidate = AutoMovieGeometryRenderMaterialOperations.IRenderMaterialCandidate;
type IRenderMaterialResolution = AutoMovieGeometryRenderMaterialOperations.IRenderMaterialResolution;
const resolveRenderMaterialCandidates = AutoMovieGeometryRenderMaterialOperations.resolveRenderMaterialCandidates;

/**
 * Resolve every material id the models declare, once each.
 *
 * One pass groups the declarations by id; each group then resolves to its one
 * definition or to the refusal a citation of that id reports. A reader indexes
 * the table by id and never resolves again.
 */
export function prepareRenderMaterialTable(
  models: readonly IAutoMovieModel[],
): Map<string, IRenderMaterialResolution> {
  const groups: Map<string, IRenderMaterialCandidate[]> = new Map<
    string,
    IRenderMaterialCandidate[]
  >();
  for (const model of models)
    for (const material of model.materials) {
      const group: IRenderMaterialCandidate[] | undefined = groups.get(
        material.id,
      );
      const candidate: IRenderMaterialCandidate = { model: model.id, material };
      if (group === undefined) groups.set(material.id, [candidate]);
      else group.push(candidate);
    }
  const table: Map<string, IRenderMaterialResolution> = new Map<
    string,
    IRenderMaterialResolution
  >();
  for (const [id, group] of groups)
    table.set(id, resolveRenderMaterialCandidates(id, group));
  return table;
}
