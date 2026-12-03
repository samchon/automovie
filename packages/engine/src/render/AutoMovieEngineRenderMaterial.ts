import type {
  AutoMovieBuiltinTexturePurpose,
  IAutoMovieMaterial,
  IAutoMovieMaterialOverlay,
  IAutoMovieModel,
  IAutoMovieRequiredMaterialTexturePurposes,
  IAutoMovieResolveMaterial,
} from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "./AutoMovieEngineRenderTarget";

/** Public operations for Auto Movie Engine Render Material. */
export namespace AutoMovieEngineRenderMaterial {
  /**
   * Resolve one cross-model material id to one complete material definition.
   *
   * A model part resolves its material inside its own model. Simulated surfaces
   * carry only an id, so their lookup population is every compiled model instead.
   * Repeating an identical record under the same stable id is one definition;
   * repeating that id with any structural difference is an ambiguity and is
   * refused. Candidate and property order cannot affect either the result or the
   * diagnostic.
   */
  export function resolveMaterial(
    props: IAutoMovieResolveMaterial.IProps,
  ): IAutoMovieMaterial {
    const candidates: IResolveMaterialCandidate[] = props.models
      .flatMap(
        (
          model: IAutoMovieModel,
        ): { model: string; material: IAutoMovieMaterial }[] =>
          model.materials
            .filter(
              (material: IAutoMovieMaterial): boolean =>
                material.id === props.material,
            )
            .map(
              (
                material: IAutoMovieMaterial,
              ): { model: string; material: IAutoMovieMaterial } => ({
                model: model.id,
                material,
              }),
            ),
      )
      .sort(
        (
          left: { model: string; material: IAutoMovieMaterial },
          right: { model: string; material: IAutoMovieMaterial },
        ): number => AutoMovieEngineRenderTarget.compareAutoMovieRenderIds(left.model, right.model),
      );
    if (candidates.length === 0)
      throw new Error(
        `material "${props.material}" is absent from the compiled model population.`,
      );
    const signature: string = materialSignature(candidates[0]!.material);
    if (
      candidates
        .slice(1)
        .some(
          (candidate: { model: string; material: IAutoMovieMaterial }): boolean =>
            materialSignature(candidate.material) !== signature,
        )
    )
      throw new Error(
        `material "${props.material}" has conflicting definitions in models: ${candidates
          .map(
            (candidate: {
              model: string;
              material: IAutoMovieMaterial;
            }): string => candidate.model,
          )
          .map((model: string): string => `"${model}"`)
          .join(", ")}.`,
      );
    return candidates[0]!.material;
  }

  /**
   * Resolve implicit lookup consumers from the material/light declarations used.
   * A radius builds its table even at zero. Overlay normal fallback is needed
   * only without a base/detail normal map. Rectangular lighting requires its two
   * tables only when a physically based surface is reachable in the same scope.
   * This lists roles and computes neither pixels nor byte estimates.
   */
  export function requiredTexturePurposes(
    props: IAutoMovieRequiredMaterialTexturePurposes.IProps,
  ): AutoMovieBuiltinTexturePurpose[] {
    const purposes: Set<AutoMovieBuiltinTexturePurpose> =
      new Set<AutoMovieBuiltinTexturePurpose>();
    for (const material of props.materials) {
      if (material.subsurfaceRadius !== undefined) purposes.add("subsurface-lut");
      if (
        (material.normalTexture === null ||
          material.normalTexture === undefined) &&
        (material.detailNormalTexture === null ||
          material.detailNormalTexture === undefined) &&
        material.overlays?.some(
          (overlay: IAutoMovieMaterialOverlay): boolean =>
            overlay.normalTexture !== null && overlay.normalTexture !== undefined,
        ) === true
      )
        purposes.add("overlay-flat-normal");
    }
    if (props.areaLights && (props.defaultPbr || props.materials.length !== 0)) {
      purposes.add("area-ltc-1");
      purposes.add("area-ltc-2");
    }
    return [...purposes];
  }

  /*
   * Canonical structural identity, independent of object property insertion.
   */
  function materialSignature(material: IAutoMovieMaterial): string {
    return JSON.stringify(canonicalObject(material));
  }

  /*
   * Sort every record key recursively; material records contain no arrays.
   */
  function canonicalObject(value: unknown): unknown {
    return value === null || typeof value !== "object"
      ? value
      : Object.fromEntries(
          Object.keys(value)
            .sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds)
            .map((key: string): [string, unknown] => [
              key,
              canonicalObject((value as Record<string, unknown>)[key]),
            ]),
        );
  }

  interface IResolveMaterialCandidate {
    model: string;
    material: IAutoMovieMaterial;
  }
}
