import type {
  IAutoMovieRenderTextureCost,
  IAutoMovieResolveShadowProfile,
} from "@automovie/interface";

/**
 * The phase's shadow casters and texture closure.
 */
export interface IMeasureRenderTexturesResult {
/**
 * Lights that render a shadow map, for the pass phase.
 */
  casters: IAutoMovieResolveShadowProfile.ICaster[];

/**
 * The texture closure rows the report lists.
 */
  textures: IAutoMovieRenderTextureCost[];

/**
 * Summed texture bytes, or `null` when any is unknown or unsafe.
 */
  textureBytes: number | null;

/**
 * Summed texture allocations, or `null` when uncertified or unsafe.
 */
  textureAllocations: number | null;
}
