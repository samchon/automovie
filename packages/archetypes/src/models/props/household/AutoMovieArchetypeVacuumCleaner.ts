import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { VACUUM_CLEANER_UNITS } from "../../../internal/vacuum-cleaner/VACUUM_CLEANER_UNITS";
import { createVacuumCleanerArchetype } from "../../../internal/vacuum-cleaner/createVacuumCleanerArchetype";

/** Declares an upright vacuum cleaner. */
export namespace AutoMovieArchetypeVacuumCleaner {
  /**
   * Declare an upright cleaner standing on its floor head at Y zero, the head's
   * front toward `+Z`.
   *
   * @param params Source location, optional scene ID and every authored
   *   dimension.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeVacuumCleaner.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVacuumCleaner.Affordance,
    AutoMovieArchetypeVacuumCleaner.Dimension
  > {
    return createVacuumCleanerArchetype(params, seed);
  }

  /**
   * Places and joints:
   *
   * - `floorHead`: the head's face on the floor, facing down.
   * - `handle`: the top bar of the loop handle.
   * - `neckHinge`: the wand's lean back over the head, up to 70 degrees, about
   *   the knuckle between the head's two cheeks.
   * - `powerTrigger`: the trigger under the loop's top bar, pulled up in its slot
   *   until it meets the bar.
   * - `powerTriggerPad`: the trigger's underside, which a finger pulls up, moving
   *   with it.
   * - `wheelSpin`: the two back wheels' shared spin about their axles.
   */
  export type Affordance =
    | "floorHead"
    | "handle"
    | "neckHinge"
    | "powerTrigger"
    | "powerTriggerPad"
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

  /** No measured range; every value is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /**
   * One authored layout, not a measured specimen, for display and for callers
   * without one. Pass it, or your own, to {@link create}.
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
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `vacuumCleaner`. */
    id?: string;
  }
}
