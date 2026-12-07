import type {
  AutoMovieBuiltinTexturePurpose,
  IAutoMovieMaterialOverlay,
  IAutoMovieRequiredMaterialTexturePurposes,
} from "@automovie/interface";

/**
 * List the built-in lookup textures the used materials and lights reach.
 *
 * A subsurface radius builds its table even at zero. An overlay normal needs
 * the flat fallback only without a base or detail normal map. Rectangular area
 * lights need their two tables only when a physically based surface is
 * reachable.
 */
export function requiredRenderTexturePurposes(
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
