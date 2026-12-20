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
  const resolution: IRenderMaterialResolution = resolveRenderMaterialCandidates(
    props.material,
    props.models.flatMap(
      (model: IAutoMovieModel): IRenderMaterialCandidate[] =>
        model.materials
          .filter(
            (material: IAutoMovieMaterial): boolean =>
              material.id === props.material,
          )
          .map(
            (material: IAutoMovieMaterial): IRenderMaterialCandidate => ({
              model: model.id,
              material,
            }),
          ),
    ),
  );
  if (!resolution.success) throw new Error(resolution.message);
  return resolution.material;
}
