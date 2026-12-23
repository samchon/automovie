import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { APPLIANCE_BANDS } from "../../../internal/cabinet-and-appliance/APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "../../../internal/cabinet-and-appliance/APPLIANCE_UNITS";
import { createApplianceArchetype } from "../../../internal/cabinet-and-appliance/createApplianceArchetype";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";

/** Constructs the appliance archetype from its recipe. */
export namespace AutoMovieArchetypeAppliance {
  /**
   * Read a saved appliance recipe and call the corresponding fixed producer.
   *
   * @param params The saved kind and its recorded model, dimensions or
   *   identifier.
   * @param seed The seed used by the selected producer under the original draw
   *   key.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeAppliance.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAppliance.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  > {
    return createApplianceArchetype(params, seed);
  }

  /**
   * The kinds of appliance, each built by its own producer:
   *
   * - `refrigerator`: a fridge-freezer, `AutoMovieArchetypeRefrigerator`.
   * - `cooker`: a freestanding range with a four-zone hob,
   *   `AutoMovieArchetypeRange`.
   * - `microwave`: a countertop microwave, `AutoMovieArchetypeMicrowave`.
   * - `washingMachine`: a front-loading washing machine,
   *   `AutoMovieArchetypeWashingMachine`.
   */
  export type Kind = "refrigerator" | "cooker" | "microwave" | "washingMachine";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "refrigerator",
    "cooker",
    "microwave",
    "washingMachine",
  ];

  /**
   * The affordance ids, by kind:
   *
   * - Refrigerator: `fridgeDoor`, `freezerDoor` (hinges), `fridgeHandle`,
   *   `freezerHandle` (handles riding them), `shelf1` to `shelf4`
   *   (stack-tops);
   * - Cooker: `top` (stack-top, the hob), `zone1` to `zone4` (stack-tops);
   * - Microwave: `door` (hinge without travel), `floor`, `top` (stack-tops);
   * - WashingMachine: `door` and its riding `doorHandle`, fixed `drumAperture`,
   *   `loadOpening`, `drumEntry`, and `drumSeat`, and `top` (stack-top).
   */
  export type Affordance =
    | "fridgeDoor"
    | "freezerDoor"
    | "fridgeHandle"
    | "freezerHandle"
    | `shelf${number}`
    | "top"
    | `zone${number}`
    | "door"
    | "floor"
    | "doorHandle"
    | "drumAperture"
    | "loadOpening"
    | "drum"
    | "drumEntry"
    | "drumSeat";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`, `width`, `depth`: the appliance along `+Y`, `+X` and `+Z`, a
   *   fridge's depth with its handles.
   * - `pullHeight`: a fridge door's handle above the floor.
   * - `cavityHeight`, `cavityWidth`, `cavityDepth`: a microwave's cavity.
   * - `door`: a washing machine's door diameter.
   * - `mass`: kilograms.
   */
  export type FreeDimension =
    | "height"
    | "width"
    | "depth"
    | "pullHeight"
    | "cavityHeight"
    | "cavityWidth"
    | "cavityDepth"
    | "door"
    | "mass";

  /**
   * Every dimension: the free ones and those of a washing machine's drum and
   * rubber lip, which no author states.
   *
   * Drum and lip are regular polygons: `Radius` reaches a corner, `Flat` a side,
   * and `HalfSide` is half the angle one side covers, degrees. The drum's
   * `drumVolume` in cubic metres over its `drumArea` in square metres gives
   * `drumDepth`.
   */
  export type Dimension =
    | FreeDimension
    | "drumRadius"
    | "drumVolume"
    | "drumHalfSide"
    | "drumArea"
    | "drumDepth"
    | "drumFlat"
    | "lipRadius"
    | "lipHalfSide"
    | "lipFlat";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<FreeDimension, number>> {
    readonly location: IAutoMovieCompilerLocation;
    /** Which appliance. */
    kind: Kind;

    /** The model's id, unique in a scene; `appliance` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = APPLIANCE_BANDS;

  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    refrigerator: AutoMovieArchetypeRefrigerator.create,
    cooker: AutoMovieArchetypeRange.create,
    microwave: AutoMovieArchetypeMicrowave.create,
    washingMachine: AutoMovieArchetypeWashingMachine.create,
  } as const satisfies Readonly<
    Record<Kind, (
      ...args: never[]
    ) => IAutoMovieModelDeclaration>
  >;
}
