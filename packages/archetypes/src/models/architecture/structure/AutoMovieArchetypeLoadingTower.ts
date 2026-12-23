import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LOADING_TOWER_UNITS } from "../../../internal/mounted-fixtures/LOADING_TOWER_UNITS";
import { createLoadingTowerArchetype } from "../../../internal/mounted-fixtures/createLoadingTowerArchetype";

/**
 * Declares a deterministic loading tower fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeLoadingTower {
  /**
   * A fictional timber loading tower with fixed wheel faces and a stage
   * gangway.
   *
   * The scene origin lies at floor level under the middle of the tower. The
   * rear boarding area projects along `-Z`. The upper platform opens through
   * the front doorway onto the level gangway along `+Z`.
   *
   * @param params Source location, authored dimensions and an optional scene id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLoadingTower.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLoadingTower.Affordance,
    AutoMovieArchetypeLoadingTower.Dimension
  > {
    return createLoadingTowerArchetype(params, seed);
  }

  /**
   * The affordance ids, each an unrotated frame with `+Y` up:
   *
   * - `boarding`: the rear boarding slab's top behind the tower at
   *   `boardingHeight`, a surface `boardingDepth` deep along `-Z` and the
   *   doorway's width across, where performers wait to climb in.
   * - `platform`: the upper floor's top inside the tower at `platformHeight`, a
   *   surface the inside width across and the tower's `depth` deep.
   * - `gangway`: the level gangway's top in front of the doorway at
   *   `platformHeight`, a surface the doorway's width across and `gangwayDepth`
   *   long along `+Z`, where performers cross out.
   * - `door`: the front doorway between the platform and the gangway, an aperture
   *   at the platform's height in the tower's front plane, `doorWidth` across
   *   and `doorHeight` tall.
   */
  export type Affordance = "boarding" | "platform" | "gangway" | "door";

  /**
   * Shell `width` along X and `depth` along Z, the upper floor's top above grade
   * (`platformHeight`), the gangway's projection from the front
   * (`gangwayDepth`), the lower floor's top (`boardingHeight`) and the boarding
   * slab's projection from the rear (`boardingDepth`), the `thickness` of every
   * floor and wall, the front doorway's `doorWidth` and `doorHeight`, the side
   * walls' height above the platform (`parapetHeight`), a wheel's `wheelRadius`
   * and `wheelWidth`, metres, and the scenic `mass`, kilograms.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "platformHeight"
    | "gangwayDepth"
    | "boardingHeight"
    | "boardingDepth"
    | "thickness"
    | "doorWidth"
    | "doorHeight"
    | "parapetHeight"
    | "wheelRadius"
    | "wheelWidth"
    | "mass";

  /** Source location, author-supplied dimensions and an optional model id. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LOADING_TOWER_UNITS;
}
