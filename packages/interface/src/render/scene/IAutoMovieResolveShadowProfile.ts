import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieLight } from "../../scene/IAutoMovieLight";
import type { IAutoMovieSceneShadows } from "../../scene/IAutoMovieSceneShadows";
import type { IAutoMovieRenderCapabilities } from "./IAutoMovieRenderCapabilities";

/**
 * Pure shadow-policy inputs and the supported allocation/submission profile.
 * Inputs are borrowed for one synchronous call; outputs are newly owned facts.
 */
export namespace IAutoMovieResolveShadowProfile {
  /**
   * Lights, policy and the filters that a renderer states.
   *
   * Scalar and light-shape admission belong to their existing validators. A null
   * policy, the policy of a scene with no environment, draws no shadow map; callers
   * with a renderer target supply that target's effective policy.
   */
  export interface IProps {
    /**
     * Borrowed lights in source order; only explicitly true castShadow
     * participates.
     */
    lights: readonly Pick<IAutoMovieLight, "id" | "type" | "castShadow">[];
    /** Effective shadow policy, or null for a pass that draws no shadow map. */
    shadows: IAutoMovieSceneShadows | null;
    /**
     * Filters the drawing backend states for each kind of light. Omitted when
     * no backend is chosen: every filter then counts as drawn.
     */
    filters?: IAutoMovieRenderCapabilities["shadowFilters"];
  }

  /**
   * The shadow maps that a pass allocates and the work they cost.
   *
   * One light owns one shadow map; a point or area light rasterizes six cube faces.
   * Directional and spot VSM add two fullscreen filtering triangles after their one
   * depth face. Disabled and noncasting lights cost no shadow work. No camera
   * culling reduces this bound.
   *
   * A casting light whose kind the renderer cannot draw with the policy's filter is
   * told with its path and has no caster. Every other light keeps its own. Without
   * stated filters every light is a caster.
   */
  export type IResult = IAutoMovieResult<IProfile, IAutoMovieConstraintError>;

  /** Supported effective policy and its casters in light order. */
  export interface IProfile {
    /** Effective global shadow enablement. A null policy is disabled. */
    enabled: boolean;
    /** Effective filtering mode. */
    type: IAutoMovieSceneShadows["type"];
    /** Casting lights that are drawn. Empty on a disabled pass. */
    casters: ICaster[];
  }

  /** One shadow-casting light and the submissions its shadow map costs. */
  export interface ICaster {
    /** Authored light id, scoped by the caller's scene or resident. */
    light: string;
    /** Depth raster faces: six for a point or area light, one for directional or spot. */
    depthFaces: number;
    /** Fullscreen filtering submissions: two for VSM and zero otherwise. */
    filterDraws: number;
  }
}
