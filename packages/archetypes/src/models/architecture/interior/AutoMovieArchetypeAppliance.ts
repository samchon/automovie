import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { APPLIANCE_BANDS } from "../../../internal/cabinet-and-appliance/APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "../../../internal/cabinet-and-appliance/APPLIANCE_UNITS";
import { createApplianceArchetype } from "../../../internal/cabinet-and-appliance/createApplianceArchetype";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";

/** The kitchen and laundry appliances by their kind: fridge, range, microwave and washer. */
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    refrigerator: true,
    cooker: true,
    microwave: true,
    washingMachine: true,
  });

  /**
   * The affordance ids, by kind:
   *
   * - Refrigerator: `fridgeDoor`, `freezerDoor` (hinges), `fridgeHandle`,
   *   `freezerHandle` (handles riding them), `shelf1` and on (stack-tops);
   * - Cooker: `top` (stack-top, the hob), `zone1` and on (stack-tops), `knob1`
   *   and on (knobs), `ovenDoor` (hinge) and its riding `ovenHandle`, `oven`
   *   (cavity) and `rack` (stack-top);
   * - Microwave: `door` (hinge) and its riding `doorHandle`, `floor`, `top`
   *   (stack-tops), `key1` and on (buttons);
   * - WashingMachine: `door` and its riding `doorHandle`, `drum` (crank), `dial`
   *   (knob), fixed `drumAperture`, `loadOpening`, `drumEntry`, and `drumSeat`,
   *   and `top` (stack-top).
   */
  export type Affordance =
    | "fridgeDoor"
    | "freezerDoor"
    | "fridgeHandle"
    | "freezerHandle"
    | `shelf${number}`
    | "top"
    | `zone${number}`
    | `knob${number}`
    | `key${number}`
    | "oven"
    | "ovenDoor"
    | "ovenHandle"
    | "rack"
    | "dial"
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
   * - `drumFlat`, `drumDepth`: a washing machine's eight-sided drum, from its axis
   *   square to a side inside, and along the axis inside.
   * - `lipRadius`: the clear radius of the rubber lip round its opening.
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
    | "drumFlat"
    | "drumDepth"
    | "lipRadius"
    | "mass";

  /** Every dimension, each of which an author may state. */
  export type Dimension = FreeDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    APPLIANCE_UNITS;

  /** What each kind is made to, beside its measurements. */
  export interface IBuild {
    /** A fridge-freezer. */
    refrigerator: AutoMovieArchetypeRefrigerator.IBuild;

    /** A range. */
    cooker: AutoMovieArchetypeRange.IBuild;

    /** A microwave. */
    microwave: AutoMovieArchetypeMicrowave.IBuild;

    /** A washing machine. */
    washingMachine: AutoMovieArchetypeWashingMachine.IBuild;
  }

  /** The build each kind takes where the author states none. */
  export const BUILD: Readonly<IBuild> = {
    refrigerator: AutoMovieArchetypeRefrigerator.BUILD,
    cooker: AutoMovieArchetypeRange.BUILD,
    microwave: AutoMovieArchetypeMicrowave.BUILD,
    washingMachine: AutoMovieArchetypeWashingMachine.BUILD,
  };

  /** The parameters of any kind. */
  export type IParams = { [K in Kind]: IKindParams<K> }[Kind];

  /**
   * One kind's parameters: any free dimension fixed to a value inside its band,
   * or every one of a specimen's.
   */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<FreeDimension, number>
  > {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Which appliance. */
    kind: K;

    /** The model's id, unique in a scene; `appliance` when absent. */
    id?: string;

    /**
     * Whether the sizes are the published ones or a specimen's of the author's
     * own, who then states every one; published when absent.
     */
    sizes?: "published" | "specimen";

    /** What this appliance is made to, over its kind's {@link BUILD}. */
    build?: Partial<IBuild[K]>;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
