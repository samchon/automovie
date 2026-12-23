import { AutoMovieGeometryShadowAdmissionOperations } from "@automovie/geometry";
import type { IAutoMovieResolveShadowProfile } from "@automovie/interface";

const resolveShadowProfileInternal = AutoMovieGeometryShadowAdmissionOperations.resolveShadowProfile;

/** Public operations for Auto Movie Engine Render Shadow. */
export namespace AutoMovieFilmRenderShadow {
  /**
   * Resolve supported shadow allocation and submission multiplicity together. One
   * light owns one shadow map; a point light rasterizes six cube faces.
   * Directional and spot VSM add two fullscreen filtering triangles after their
   * one depth face. Area lights allocate no shadow map. Disabled and noncasting
   * lights therefore cost no shadow work. No camera culling reduces this bound.
   *
   * A filter that `filters` does not state for a casting light's kind is refused
   * with the original light path, before any resource or fictitious work is
   * priced. Scalar and light-shape admission belong to their existing validators. A null policy, a scene with no environment,
   * draws no shadow map and costs none.
   */
  export function resolveAutoMovieShadowProfile(
    props: IAutoMovieResolveShadowProfile.IProps,
  ): IAutoMovieResolveShadowProfile.IResult {
    return resolveShadowProfileInternal(props);
  }
}
