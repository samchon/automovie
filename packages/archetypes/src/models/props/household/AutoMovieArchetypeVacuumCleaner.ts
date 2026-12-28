import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareVacuumCleanerPart } from "../../../internal/household-parts/declareVacuumCleanerPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { VACUUM_CLEANER_BUILD } from "../../../internal/vacuum-cleaner/VACUUM_CLEANER_BUILD";
import { VACUUM_CLEANER_COLORS } from "../../../internal/vacuum-cleaner/VACUUM_CLEANER_COLORS";
import { VACUUM_CLEANER_UNITS } from "../../../internal/vacuum-cleaner/VACUUM_CLEANER_UNITS";
import { createVacuumCleanerArchetype } from "../../../internal/vacuum-cleaner/createVacuumCleanerArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an upright vacuum cleaner. */
export namespace AutoMovieArchetypeVacuumCleaner {
  /**
   * Declare an upright cleaner standing on its floor head at Y zero, the head's
   * front toward `+Z`.
   *
   * @param params Source location, optional scene ID and every authored
   *   dimension.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeVacuumCleaner.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVacuumCleaner.Affordance,
    AutoMovieArchetypeVacuumCleaner.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createVacuumCleanerArchetype(own, seed),
      detail,
      PROP_DETAILS.vacuumCleaner,
    );
  }

  /**
   * Places and joints:
   *
   * - `floorHead`: the head's face on the floor, facing down.
   * - `grip`: the top bar of the loop handle.
   * - `neckHinge`: the wand's lean back over the head, as far as the build says, about
   *   the knuckle between the head's two cheeks.
   * - `powerTrigger`: the trigger under the loop's top bar, pulled up in its slot
   *   until it meets the bar.
   * - `powerTriggerPush`: the trigger's underside, which a finger pulls up, moving
   *   with it.
   * - `wheelSpin`: the two back wheels' shared spin about their axles.
   */
  export type Affordance =
    | "floorHead"
    | "grip"
    | "neckHinge"
    | "powerTrigger"
    | "powerTriggerPush"
    | "wheelSpin";

  /**
   * Every measurement:
   *
   * - `headWidth`, `headDepth`, `headHeight`: the floor head.
   * - `wheelDiameter`, `wheelWidth`: the back wheels.
   * - `wandLength`, `wandDiameter`: the wand from the neck to the handle.
   * - `canisterDiameter`, `canisterHeight`: the dust canister before the wand.
   * - `handleReach`, `handleDiameter`: how far the loop reaches back and its
   *   bar's girth.
   * - `triggerTravel`: how far the trigger is pulled.
   * - `mass`: the whole cleaner, kilograms.
   */
  export type Dimension =
    | "headWidth"
    | "headDepth"
    | "headHeight"
    | "wheelDiameter"
    | "wheelWidth"
    | "wandLength"
    | "wandDiameter"
    | "canisterDiameter"
    | "canisterHeight"
    | "handleReach"
    | "handleDiameter"
    | "triggerTravel"
    | "mass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VACUUM_CLEANER_UNITS;

  /** No measured range; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /**
   * One layout for display and for callers without a measured cleaner. Its
   * sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    headWidth: 0.3,
    headDepth: 0.22,
    headHeight: 0.08,
    wheelDiameter: 0.09,
    wheelWidth: 0.03,
    wandLength: 0.85,
    wandDiameter: 0.035,
    canisterDiameter: 0.16,
    canisterHeight: 0.32,
    handleReach: 0.15,
    handleDiameter: 0.03,
    triggerTravel: 0.008,
    mass: 5,
  };

  /** Source position, optional scene ID and every measurement. */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, Record<Dimension, number> {
    /** How it is made, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `vacuumCleaner`. */
    id?: string;
  }

  /** How a cleaner is made, in shares of the named size. */
  export interface IBuild {
    /** How far the head's upper and lower edges are cut in, of its height. */
    bevel: number;

    /** The cut of the head's upright corners, of its height. */
    corner: number;

    /** Where the head's level top ends ahead of the middle, of the way to its front. */
    roofFront: number;

    /** How far the neck stands behind the head's middle, of its depth. */
    neckBack: number;

    /** Room between the head and a wheel, in wheel widths. */
    wheelGap: number;

    /** Diameter of a wheel's sides, of the wheel's. */
    wheelEdge: number;

    /** Width of the slope at either edge of its tread, of the wheel's. */
    wheelBevel: number;

    /** Diameter of the hole for its axle, of the wheel's. */
    wheelBore: number;

    /** Diameter of an axle, of the wheel's. */
    axle: number;

    /** Where an axle begins in the head, of the way from the middle to the head's side. */
    axleRoot: number;

    /** Length of the knuckle between the two cheeks, in wand diameters. */
    knuckle: number;

    /** Thickness of a cheek, in wand diameters. */
    cheek: number;

    /** Height of the canister's foot over the head, in wand diameters. */
    canisterLift: number;

    /** Diameter of the canister's ends, of its own. */
    canisterEdge: number;

    /** Height of the slope at either end, of the canister's. */
    canisterBevel: number;

    /** Width of what joins the canister to the wand, in wand diameters. */
    mountWidth: number;

    /** Its height, of the canister's. */
    mountHeight: number;

    /** How far the trigger's middle lies behind the wand, of the loop's reach. */
    triggerBack: number;

    /** Length of the trigger along the bar, of the loop's reach. */
    triggerLength: number;

    /** Width of the trigger, of the bar's diameter. */
    triggerWidth: number;

    /** Height of the trigger, in its travels. */
    triggerHeight: number;

    /** Room between the trigger and either wall of its housing, of the bar's diameter. */
    triggerGap: number;

    /** Thickness of either wall, of the bar's diameter. */
    housingWall: number;

    /** Length of either wall along the bar, of the loop's reach. */
    housingLength: number;

    /** How far the walls hang below the bar, in the trigger's travels. */
    housingDrop: number;

    /** How far the wand leans back, degrees. */
    lean: number;
  }

  /**
   * The making of a cleaner whose author states none. The sizes are estimates
   * that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = VACUUM_CLEANER_BUILD;

  /**
   * What of a cleaner has a color of its own:
   *
   * - `body`: the head, the cheeks and the canister.
   * - `dark`: the wheels, the knuckle, the handle and the housing.
   * - `metal`: the wand and the axles.
   * - `trigger`: the trigger.
   */
  export type Colored = "body" | "dark" | "metal" | "trigger";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> =
    VACUUM_CLEANER_COLORS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of a cleaner. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** How it is made, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the cleaner of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare an upright cleaner standing on its floor head, the head's front toward `+Z`.
   *
   * It has `floorHead`, the face on the floor, `grip` on the loop's top bar and
   * `powerTriggerPush` under the trigger. The controls are `neckHinge`, which leans the wand
   * back, `powerTrigger`, which rides the wand, and `wheelSpin`, the turn of both back wheels.
   * It can roll on the bands `leftWheel` and `rightWheel`.
   *
   * @param params What differs from the estimated cleaner.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareVacuumCleanerPart(params, REFERENCE, BUILD);
  }
}
