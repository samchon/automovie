import type {
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieResolveMaterial,
} from "@automovie/interface";

import type { IRenderMaterialCandidate } from "./IRenderMaterialCandidate";
import type { IRenderMaterialResolution } from "./IRenderMaterialResolution";
import { resolveRenderMaterialCandidates } from "./resolveRenderMaterialCandidates";

/** Resolve one cross-model material id, refusing an absent or ambiguous one. */
export function resolveRenderMaterial(
  props: IAutoMovieResolveMaterial.IProps,
): IAutoMovieMaterial {
  const candidates: IRenderMaterialCandidate[] = [];
  for (let i: number = 0; i < props.models.length; ++i) {
    const model: IAutoMovieModel = props.models[i]!;
    const materials: readonly IAutoMovieMaterial[] = model.materials;
    for (let j: number = 0; j < materials.length; ++j) {
      const material: IAutoMovieMaterial = materials[j]!;
      if (material.id === props.material)
        candidates.push({ model: model.id, material });
    }
  }
  const resolution: IRenderMaterialResolution = resolveRenderMaterialCandidates(
    props.material,
    candidates,
  );
  if (!resolution.success) throw new Error(resolution.message);
  return resolution.material;
}
