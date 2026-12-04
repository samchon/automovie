import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeLoadingTowerData } from "../internal/building-access/AutoMovieArchetypeLoadingTowerData";

import { createLoadingTowerArchetype } from "../internal/mounted-fixtures/createLoadingTowerArchetype";

/**
 * Creates a deterministic loading tower fixture and exposes its construction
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
   * @param params Dimensions the author fixes, and an optional scene id.
   * @param seed Seed for dimensions left free, or the band midpoints when
   *   absent.
   * @returns The fixed scenery and its model-local staging contacts.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeLoadingTower.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLoadingTower.Affordance,
    AutoMovieArchetypeLoadingTower.Dimension
  > {
    return createLoadingTowerArchetype(params, seed);
  }

  /* Dimensions and staging contacts of {@link AutoMovieArchetypeLoadingTower}. */
  /**
   * The affordance ids, each an unrotated frame with `+Y` up:
   *
   * - `boarding`: the rear boarding slab's top behind the tower, 0.35 m above the
   *   floor, a surface 0.85 m deep along `-Z` and the doorway's width (56% of
   *   the tower's `width`) across, where performers wait to climb in.
   * - `platform`: the upper floor's top inside the tower at `platformHeight`, a
   *   surface the inside width across and the tower's `depth` deep.
   * - `gangway`: the level gangway's top in front of the doorway at
   *   `platformHeight`, a surface the doorway's width across and `gangwayDepth`
   *   long along `+Z`, where performers cross out.
   * - `door`: the front doorway between the platform and the gangway, an aperture
   *   at the platform's height in the tower's front plane, the doorway's width
   *   across and 2.05 m tall.
   */
  export type Affordance = "boarding" | "platform" | "gangway" | "door";

  /**
   * Shell width along X, shell depth along Z, upper floor above grade, gangway
   * projection from the front, and scenic mass.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "platformHeight"
    | "gangwayDepth"
    | "mass";

  /** Author-fixed dimensions within the scene bands and an optional model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    depth: "m",
    platformHeight: "m",
    gangwayDepth: "m",
    mass: "kg",
  };

  /** Scene blockout bands, chosen for actor staging and silhouette. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.of(
      "m",
      1.8,
      2.6,
      `Fictional scene footprint. Finish reference: ${AutoMovieArchetypeLoadingTowerData.OAK_AND_IRON}`,
      true,
    ),
    depth: AutoMovieArchetypeBand.of(
      "m",
      1.9,
      2.7,
      "Fictional scene footprint",
      true,
    ),
    platformHeight: AutoMovieArchetypeBand.of(
      "m",
      2.3,
      3.1,
      "Fictional upper staging level",
      true,
    ),
    gangwayDepth: AutoMovieArchetypeBand.of(
      "m",
      0.7,
      1.2,
      "Fictional gangway staging area",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      160,
      240,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
