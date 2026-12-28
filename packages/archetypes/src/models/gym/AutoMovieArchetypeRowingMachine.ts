import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareRowingMachinePart } from "../../internal/gym-parts/declareRowingMachinePart";
import { ROWING_MACHINE_LEGS } from "../../internal/training-apparatus/ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_UNITS } from "../../internal/training-apparatus/ROWING_MACHINE_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createRowingMachineArchetype } from "../../internal/training-apparatus/createRowingMachineArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A rowing machine or ergometer with a sliding seat and a handle on a chain. */
export namespace AutoMovieArchetypeRowingMachine {
  /**
   * A rowing machine (an ergometer): a monorail with a sliding seat, a flywheel
   * at the front, two foot stretchers and a handle on its chain.
   *
   * The rail runs along `Z` centred over the origin, its front (the flywheel's
   * end) toward `+Z`, so the rower sits facing `+Z`. `seat` is the seat at its
   * catch-most place near the feet, `+Z` the way the rower faces; `handle` the
   * bar the hands pull, along `X` in front of the stretchers at rest on its
   * hook, with the chain from its middle to the housing; `leftFoot` and `rightFoot` the stretchers' plates, tilted back toward
   * the rower. The seat and the handle travel toward `-Z` through separate
   * sliders. Both grip sites move with the handle. A `fan` turns in the housing when
   * one is given.
   *
   * Use `detail: "high"` for a padded seat, ribbed foot plates, a grooved handle and a
   * finished rail, flywheel and feet.
   *
   * @param params The legs or a seat height and a mass, and the measured sizes.
   * @param seed The seed that draws the legs when they are not given.
   * @returns The admitted model or the independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeRowingMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRowingMachine.Affordance,
    AutoMovieArchetypeRowingMachine.Dimension
  > {
    const { detail, ...machine } = params;
    return dressModel(
      createRowingMachineArchetype(machine, seed),
      detail,
      TRAINING_DRESSES.rowingMachine,
    );
  }

  /**
   * The affordance ids:
   *
   * - `seat`: the seat at the catch, `+Z` the way the rower faces.
   * - `handle`: the handle, a bar along `X` taken from the rower's side.
   * - `leftGrip`, `rightGrip`: the handle's half on `+X` and on `-X`.
   * - `seatTravel`, `handleTravel`: the sliders the seat and the handle run on.
   * - `leftFoot`, `rightFoot`: the stretchers' plates, `+Y` out toward the soles.
   * - `fan`: the fan's axle, free to turn, when there is one.
   */
  export type Affordance =
    | "seat" | "seatTravel" | "handle" | "handleTravel"
    | "leftGrip" | "rightGrip" | "leftFoot" | "rightFoot" | "fan";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatHeight`: the seat's top above the floor.
   * - `length`: the rail's.
   * - `width`: the feet's.
   * - `handleWidth`: the handle's.
   * - `reach`: the seat's front behind the machine's front, at the catch.
   * - `caseWidth`, `caseHeight`, `caseDepth`: the housing's across, up and along.
   * - `handleRise`, `handleInset`: the handle at rest above the rail and behind the front.
   * - `plateInset`, `plateGap`: the foot plates behind the front and apart.
   * - `chain`: the chain's diameter.
   * - `fanDiameter`, `fanThickness`, `fanOpening`, `fanStay`: the fan's, as `IFan` names
   *   them.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "seatHeight"
    | "length"
    | "width"
    | "handleWidth"
    | "rail"
    | "seatWidth"
    | "seatDepth"
    | "seatThickness"
    | "reach"
    | "plateWidth"
    | "plateHeight"
    | "plateThickness"
    | "tilt"
    | "grip"
    | "footDepth"
    | "caseWidth"
    | "caseHeight"
    | "caseDepth"
    | "handleRise"
    | "handleInset"
    | "plateInset"
    | "plateGap"
    | "seatTravel"
    | "handleTravel"
    | "mass"
    | "chain"
    | "fanDiameter"
    | "fanThickness"
    | "fanOpening"
    | "fanStay";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ROWING_MACHINE_UNITS;

  /** Concept2's legs. */
  export type Legs = "standard" | "tall";

  /**
   * Each legs' seat height and mass, metres and kilograms:
   * Concept2's "14 in (36 cm) from the floor on the standard legs and 20 in (51
   * cm) on the tall legs", "57 lb on the standard legs, 68 lb on the tall legs"
   * (https://www.concept2.com/ergs/rowerg).
   */
  export const LEGS: Readonly<
    Record<Legs, Readonly<Partial<Record<Dimension, number>>>>
  > = ROWING_MACHINE_LEGS;

  /**
   * The parts that have a color of their own:
   *
   * - `rail`: the rail and its feet.
   * - `housing`, `fan`: round the flywheel, and what turns in it.
   * - `metal`: the fan's axle and stays, and the plates of the feet.
   * - `seat`, `handle`, `chain`: each its own.
   */
  export type Colored = "rail" | "seat" | "housing" | "fan" | "metal" | "handle" | "chain";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.rowingMachine;

  /**
   * The parameters: the measured assembly, and what Concept2's machine gives
   * where the author states nothing: `length`, `width`, and by its legs
   * `seatHeight` and `mass`.
   */
  export interface IParams
    extends Record<
        Exclude<Dimension, "length" | "width" | "seatHeight" | "mass" | "chain" | "fanDiameter" | "fanThickness" | "fanOpening" | "fanStay">, number
      >,
      Partial<Record<"length" | "width" | "seatHeight" | "mass" | "chain", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /**
     * Concept2's legs, which give a seat height and a mass the author leaves out, or a
     * `specimen`'s, whose author states both; drawn from the seed when absent.
     */
    legs?: Legs | "specimen";

    /** The fan that turns in the housing, metres; the housing is closed when absent. */
    fan?: IFan;

    /** The model's id, unique in a scene; `rowingMachine` when absent. */
    id?: string;
  }

  /** A fan on an axle between two stays in the housing's opening, metres. */
  export interface IFan {
    /** Across the fan. */
    diameter: number;

    /** Along its axle. */
    thickness: number;

    /**
     * Diameter of the housing's opening round it; midway between the fan and
     * the housing's nearest side when absent, an estimated share.
     */
    opening?: number;

    /**
     * Radius of the axle and of either stay; a quarter of the room on each side
     * of the fan when absent, an estimated share.
     */
    stay?: number;
  }

  /** Every size is stated or the reference machine's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    legs: kindsOf<Legs>({
      standard: true,
      tall: true,
    }),
  } as const;

  /** Reference measurements in metres and degrees. */
  export const REFERENCE = {
    handleWidth: 0.5,
    rail: 0.08,
    seatWidth: 0.3,
    seatDepth: 0.25,
    seatThickness: 0.05,
    reach: 0.9,
    plateWidth: 0.12,
    plateHeight: 0.28,
    plateThickness: 0.02,
    tilt: 40,
    grip: 0.032,
    footDepth: 0.06,
    caseWidth: 0.3,
    caseHeight: 0.5,
    caseDepth: 0.46,
    fan: { diameter: 0.4, thickness: 0.12 },
    handleRise: 0.35,
    handleInset: 0.48,
    plateInset: 0.55,
    plateGap: 0.04,
    seatTravel: 0.8,
    handleTravel: 1.1,
  } as const;

  /** A rowing machine as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly legs?: Legs | "specimen";
    readonly seatHeight?: PartMeasure;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly chain?: PartMeasure;
    readonly handleWidth?: PartMeasure;
    readonly rail?: PartMeasure;
    readonly seatWidth?: PartMeasure;
    readonly seatDepth?: PartMeasure;
    readonly seatThickness?: PartMeasure;
    readonly reach?: PartMeasure;
    readonly plateWidth?: PartMeasure;
    readonly plateHeight?: PartMeasure;
    readonly plateThickness?: PartMeasure;
    readonly tilt?: PartMeasure;
    readonly grip?: PartMeasure;
    readonly footDepth?: PartMeasure;
    readonly caseWidth?: PartMeasure;
    readonly caseHeight?: PartMeasure;
    readonly caseDepth?: PartMeasure;
    readonly handleRise?: PartMeasure;
    readonly handleInset?: PartMeasure;
    readonly plateInset?: PartMeasure;
    readonly plateGap?: PartMeasure;
    readonly seatTravel?: PartMeasure;
    readonly handleTravel?: PartMeasure;
    readonly fan?: Readonly<{
      readonly diameter: PartMeasure;
      readonly thickness: PartMeasure;
      readonly opening?: PartMeasure;
      readonly stay?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a rowing machine (ergometer) as one part along `Z` with sliding seat, chain-linked
   * handle, foot stretchers and optional fan.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRowingMachinePart(params);
  }
}
