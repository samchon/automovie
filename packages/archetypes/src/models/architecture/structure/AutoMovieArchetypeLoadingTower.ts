import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareLoadingTowerPartParams } from "../../../internal/architecture-parts/IDeclareLoadingTowerPartParams";
import { declareLoadingTowerPart } from "../../../internal/architecture-parts/declareLoadingTowerPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { LOADING_TOWER_UNITS } from "../../../internal/mounted-fixtures/LOADING_TOWER_UNITS";
import { createLoadingTowerArchetype } from "../../../internal/mounted-fixtures/createLoadingTowerArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a timber tower on wheels with a gangway. */
export namespace AutoMovieArchetypeLoadingTower {
  /**
   * A fictional timber loading tower on four wheels with a stage gangway.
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
    const { detail, ...physical } = params;
    return dressModel(
      createLoadingTowerArchetype(physical, seed),
      detail,
      FITTING_DETAILS.loadingTower,
    );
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
   *
   * The wheels are named `<side>-<end>-wheel`, such as `left-front-wheel`; the
   * left ones stand on `-X`. Each turns without a stop about `+X` and rolls on
   * its `wheelRadius`, and a positive turn rolls the tower along `+Z`.
   */
  export type Affordance =
    | "boarding"
    | "platform"
    | "gangway"
    | "door"
    | `${"left" | "right"}-${"rear" | "front"}-wheel`;

  /**
   * Shell `width` along X and `depth` along Z, the upper floor's top above grade
   * (`platformHeight`), the gangway's projection from the front
   * (`gangwayDepth`), the lower floor's top (`boardingHeight`) and the boarding
   * slab's projection from the rear (`boardingDepth`), the `thickness` of every
   * floor and wall, the front doorway's `doorWidth` and `doorHeight`, the side
   * walls' height above the platform (`parapetHeight`), a wheel's `wheelRadius`
   * and `wheelWidth`, metres, and the scenic `mass`, kilograms.
   *
   * The running gear's own measures may be left out: the `wheelbase` between
   * the front and rear axles is then half the depth, and a hub's `hubRadius`
   * and its `hubReach` beyond the wheel are estimated shares of the wheel's.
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
    | "mass"
    | RunningDimension;

  /** The measures of the running gear that an author may leave out. */
  export type RunningDimension = "wheelbase" | "hubRadius" | "hubReach";

  /** Source location, author-supplied dimensions and an optional model id. */
  export interface IParams
    extends
      Record<Exclude<Dimension, RunningDimension>, number>,
      Partial<Record<RunningDimension, number>>,
      Detail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene-unique model id, defaulting to the producer's name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"timber" | "floor" | "trim" | "hub", string>>>;
  }

  /** Model lengths are metres and mass is kilograms. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LOADING_TOWER_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    width: 2.2,
    depth: 2.3,
    platformHeight: 2.7,
    gangwayDepth: 0.95,
    boardingHeight: 0.35,
    boardingDepth: 0.85,
    thickness: 0.12,
    doorWidth: 1.23,
    doorHeight: 2.05,
    parapetHeight: 0.94,
    wheelRadius: 0.44,
    wheelWidth: 0.16,
    mass: 200,
  } as const;

  /** Parameters for declaring a wheeled loading tower as a reusable part. */
  export type IPartParams = IDeclareLoadingTowerPartParams;

  /**
   * Declare a wheeled timber loading tower as a composable part with rolling wheel
   * bands, `boarding`, `platform`, `gangway` and `door` sites. Pass `detail: "high"`
   * on `AutoMovieArchetypePart.use(...)` for treaded decks, moulded jambs and wheels.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareLoadingTowerPart(params);
  }
}
