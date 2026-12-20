import type {
  AutoMovieBuiltinTexturePurpose,
  IAutoMovieMaterial,
  IAutoMovieRequiredMaterialTexturePurposes,
  IAutoMovieResolveMaterial,
} from "@automovie/interface";

import { defaultRenderMaterial } from "../internal/render-material/defaultRenderMaterial";
import { renderAlphaMode } from "../internal/render-material/renderAlphaMode";
import { requiredRenderTexturePurposes } from "../internal/render-material/requiredRenderTexturePurposes";
import { resolveRenderMaterial } from "../internal/render-material/resolveRenderMaterial";

/** Public operations for Auto Movie Engine Render Material. */
export namespace AutoMovieGeometryRenderMaterial {
  /** Use authored coverage when present. Lower opacity otherwise selects blending. */
  export function alphaMode(
    material: Pick<IAutoMovieMaterial, "alphaMode" | "opacity">,
  ): NonNullable<IAutoMovieMaterial["alphaMode"]> {
    return renderAlphaMode(material);
  }

  /** Linear surface coefficients for a part with no assigned material. */
  export function defaultMaterial(): Pick<IAutoMovieMaterial, "baseColor" | "metallic" | "roughness"> {
    return defaultRenderMaterial();
  }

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
    return resolveRenderMaterial(props);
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
    return requiredRenderTexturePurposes(props);
  }
}
