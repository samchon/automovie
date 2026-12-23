import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelBand } from "@automovie/interface";

import { TABLE_ALTAR_PEDESTAL } from "../../internal/table-geometry/TABLE_ALTAR_PEDESTAL";
import { TABLE_BANDS } from "../../internal/table-geometry/TABLE_BANDS";
import { TABLE_COUNTER_OVERHANG } from "../../internal/table-geometry/TABLE_COUNTER_OVERHANG";
import { TABLE_LEG_INSET } from "../../internal/table-geometry/TABLE_LEG_INSET";
import { TABLE_LEG_RADIUS } from "../../internal/table-geometry/TABLE_LEG_RADIUS";
import { TABLE_PUPIL_TOP } from "../../internal/table-geometry/TABLE_PUPIL_TOP";
import { TABLE_SIZES } from "../../internal/table-geometry/TABLE_SIZES";
import { TABLE_UNITS } from "../../internal/table-geometry/TABLE_UNITS";
import { addTableContacts } from "../../internal/table-geometry/addTableContacts";
import { createTableArchetype } from "../../internal/table-geometry/createTableArchetype";

/** Creates tables and counters with named work surfaces and edges. */
export namespace AutoMovieArchetypeTable {
  /**
   * Creates a table or counter with its physical top and contact frames.
   *
   * The top sits above the floor origin, with length along `+X` and front
   * toward `+Z`. Use `top` for surface contact and `stack` to support a placed
   * prop on the same area. The named edges give their respective ledges. A bar
   * counter sets its base back by 0.305 m under the front.
   *
   * @example
   *   const counter = AutoMovieArchetypeTable.create({
   *     location, kind: "serviceCounter", mass: 62,
   *     size: "length36",
   *   });
   *   const publication = compiler.model.compile(counter);
   *
   * @param params The kind, optional catalogue size and fixed band dimensions.
   * @param seed Finite numeric seed for omitted band and catalogue choices.
   *   Without a seed, specify all variable dimensions and choices.
   * @returns The table declaration with its named sites.
   */
  export function create(
    params: AutoMovieArchetypeTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTable.Affordance,
    AutoMovieArchetypeTable.Dimension
  > {
    return addTableContacts(createTableArchetype(params, seed), params);
  }

  /**
   * The kinds of table, each selecting its support geometry and dimension
   * choices:
   *
   * - `dining`: a dining table.
   * - `desk`: a desk.
   * - `counter`: a counter whose top reaches past its base at the front.
   * - `coffee`: a low coffee table.
   * - `bar`: a bar counter, its base set back 0.305 m under the front.
   * - `serviceCounter`: a service counter in Delfield's 30, 36 or 50 in lengths.
   * - `workbench`: a workbench.
   * - `pupilDesk`: a pupil's desk in Smith System's 19 to 31 in heights.
   * - `altar`: an altar top on two pedestals.
   */
  export type Kind =
    | "dining"
    | "desk"
    | "counter"
    | "coffee"
    | "bar"
    | "serviceCounter"
    | "workbench"
    | "pupilDesk"
    | "altar";

  /** Lists the kinds accepted by the factory at runtime. */
  export const KINDS: readonly Kind[] = [
    "dining",
    "desk",
    "counter",
    "coffee",
    "bar",
    "serviceCounter",
    "workbench",
    "pupilDesk",
    "altar",
  ];

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** None: a dining table has no read sizes. */
    dining: never;

    /** None: a desk has no read sizes. */
    desk: never;

    /** None: a counter has no read sizes. */
    counter: never;

    /** None: a coffee table has no read sizes. */
    coffee: never;

    /** None: a bar table has no read sizes. */
    bar: never;

    /** Delfield's 30, 36 and 50 in service counter lengths. */
    serviceCounter: "length30" | "length36" | "length50";

    /** None: a workbench has no read sizes. */
    workbench: never;

    /** Smith System's pupil desk heights, 19 to 31 in in 1 in steps. */
    pupilDesk:
      | "height19"
      | "height20"
      | "height21"
      | "height22"
      | "height23"
      | "height24"
      | "height25"
      | "height26"
      | "height27"
      | "height28"
      | "height29"
      | "height30"
      | "height31";

    /** None: an altar has no read sizes. */
    altar: never;
  }

  /**
   * The sizes a sheet lists in steps: a service counter's lengths (`length30`,
   * `length36`, `length50`, Delfield's 30, 36 and 50 in) and a pupil desk's
   * heights (`height19` to `height31`, Smith System's 19 to 31 in in 1 in
   * steps).
   */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's listed sizes, each with the dimension it
   * fixes, metres; a kind not listed has none.
   */
  export const SIZES: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = TABLE_SIZES;

  /** Authored distance of the legs' centres in from the top's edges, metres. */
  export const LEG_INSET: number = TABLE_LEG_INSET;

  /** Authored radius of a leg, metres. */
  export const LEG_RADIUS: number = TABLE_LEG_RADIUS;

  /**
   * Authored reach of a counter's and a service counter's top past its base at
   * the front, metres.
   */
  export const COUNTER_OVERHANG: number = TABLE_COUNTER_OVERHANG;

  /** A pupil desk's top thickness, metres: its sheet's 5/8 in. */
  export const PUPIL_TOP: number = TABLE_PUPIL_TOP;

  /**
   * Authored size of an altar's two pedestals as shares of its top's length and
   * depth.
   */
  export const ALTAR_PEDESTAL: Readonly<IAltarPedestal> =
    TABLE_ALTAR_PEDESTAL;

  /**
   * The affordance ids:
   *
   * - `top`: the top as a face a person writes, leans or places a hand on.
   * - `stack`: the same top as a face an object is set down on.
   * - `front`, `back`, `left`, `right`: the top's edges on `+Z`, `-Z`, `+X` and
   *   `-X`, each facing out.
   * - `perchEdge`: the front edge as a seat to perch on, facing `+Z`.
   * - `frontLeftLift`, `frontRightLift`, `rearLeftLift`, `rearRightLift`: hook
   *   grips under the corners of the top to carry the table between people, left
   *   `+X`, front `+Z`. A table on legs (dining, desk, coffee, workbench, pupil
   *   desk) is taken by the side edges, and an altar by the front and rear
   *   edges, which reach out past its pedestals. A counter, a service counter
   *   and a bar have none: they stay where they are fitted, and the base closes
   *   the back and the sides from the top to the floor. A person works at their
   *   `front` edge and never carries them.
   */
  export type Affordance =
    | "perchEdge"
    | "frontLeftLift"
    | "frontRightLift"
    | "rearLeftLift"
    | "rearRightLift"
    | "top"
    | "stack"
    | "front"
    | "back"
    | "left"
    | "right";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `length`: the top along `+X`.
   * - `depth`: the top along `+Z`.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "length" | "depth" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLE_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    readonly location: IAutoMovieCompilerLocation;
    /** Table or counter kind. */
    kind: K;

    /**
     * A service counter's nominal length or a pupil desk's height.
     */
    size?: IKindSizes[K];

    /** Scene ID, defaulting to `table`. */
    id?: string;
  }

  /**
   * Sourced bands. Supply the installed mass except for the pupil desk,
   * the run length of a desk, counter or bar and the coffee table height.
   */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> =
    TABLE_BANDS;

  /**
   * An altar pedestal's size as shares of the top, the shape of
   * `ALTAR_PEDESTAL`.
   */
  export interface IAltarPedestal {
    /** Each pedestal's width as a share of the top's length. */
    width: number;

    /** Each pedestal's depth as a share of the top's depth. */
    depth: number;
  }
}
