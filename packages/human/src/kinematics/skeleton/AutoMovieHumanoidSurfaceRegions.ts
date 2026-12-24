import { type AutoMovieHumanoidRegion } from "@automovie/interface";

import { HUMANOID_SURFACE_REGION_LIST } from "../../internal/humanoid-rom/HUMANOID_SURFACE_REGION_LIST";
import { HUMANOID_SURFACE_REGION_TABLE } from "../../internal/humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";
import type { IHumanoidSurfaceRegion } from "../../internal/humanoid-rom/IHumanoidSurfaceRegion";
import type { IAutoMovieHumanSurfaceRegions } from "../../typings/IAutoMovieHumanSurfaceRegions";


/**
 * The definitions of the anatomical regions a humanoid's surfaces resolve
 * (`resolveAutoMovieHumanoidSurfaces`): each region's station on a bone's
 * segment and its outward direction in the rest frame, the ray that finds its
 * point on the colliders.
 */
export namespace AutoMovieHumanoidSurfaceRegions {
  /** One region and its definition. */
  export type IRegion = IHumanoidSurfaceRegion;

  /**
   * Every region with its definition, in order, both sides from one list: +X is
   * the body's left.
   */
  export const LIST: readonly IRegion[] = HUMANOID_SURFACE_REGION_LIST;

  /** Every region's definition, as a field of its name. */
  export const TABLE: Readonly<
    Partial<
      Record<
        AutoMovieHumanoidRegion,
        IAutoMovieHumanSurfaceRegions.IDefinition
      >
    >
  > = HUMANOID_SURFACE_REGION_TABLE;
}
