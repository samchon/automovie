import { AutoMovieGeometryShadowAdmissionOperations } from "@automovie/geometry";
import type { IAutoMovieResolveShadowProfile } from "@automovie/interface";

const resolveShadowProfileInternal = AutoMovieGeometryShadowAdmissionOperations.resolveShadowProfile;

/** Public operations for Auto Movie Engine Render Shadow. */
export namespace AutoMovieFilmRenderShadow {
  /**
   * Resolve the shadow maps that a pass allocates and the work they cost. One light
   * owns one shadow map; a point or area light rasterizes six cube faces.
   * Directional and spot VSM add two fullscreen filtering triangles after their one
   * depth face. Disabled and noncasting lights cost no shadow work. No camera
   * culling reduces this bound.
   *
   * A casting light whose kind `filters` does not state for the policy's filter is
   * told with its path and left out alone. A null policy, that of a scene with no
   * environment, draws no shadow map and costs none.
   */
  export function resolveAutoMovieShadowProfile(
    props: IAutoMovieResolveShadowProfile.IProps,
  ): IAutoMovieResolveShadowProfile.IResult {
    return resolveShadowProfileInternal(props);
  }
}
