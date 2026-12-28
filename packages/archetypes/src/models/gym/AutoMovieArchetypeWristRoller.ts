import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareWristRollerPart } from "../../internal/gym-parts/declareWristRollerPart";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { WRIST_ROLLER_UNITS } from "../../internal/strength-equipment/WRIST_ROLLER_UNITS";
import { createWristRoller } from "../../internal/strength-equipment/createWristRoller";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A bar that both hands turn to wind up a strap with a load on it. */
export namespace AutoMovieArchetypeWristRoller {
  /**
   * Declares one wrist roller held level along `X`, its strap run out.
   *
   * The origin is the middle of the bar. The user is at `-Z` and faces `+Z`.
   * Turning the bar by `turn` winds the strap up and raises the clip that the load
   * hangs from.
   *
   * Use `detail: "high"` for grooved grips with plugged ends round the bar.
   *
   * @param params The roller's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWristRoller.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWristRoller.Affordance,
    AutoMovieArchetypeWristRoller.Dimension
  > {
    const { detail, ...roller } = params;
    return dressModel(
      createWristRoller(roller, seed),
      detail,
      STRENGTH_DRESSES.wristRoller,
    );
  }

  /**
   * The affordance ids:
   *
   * - `turn`: the bar about its axis, degrees from the strap run out. A positive turn
   *   winds it up.
   * - `raise`: how far the clip has come up, metres; it follows `turn`.
   * - `leftGrip`, `rightGrip`: the grips at `+X` and `-X`.
   * - `load`: the end of the clip, where a plate or a kettlebell hangs.
   */
  export type Affordance = "turn" | "raise" | "leftGrip" | "rightGrip" | "load";

  /**
   * Every dimension, described at the parameters. The last two follow from the
   * others: the bar between the hands and the clip's whole way.
   */
  export type Dimension =
    | "length" | "diameter" | "hand" | "core" | "strap" | "cord" | "clip" | "mass"
    | "middle" | "rise";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WRIST_ROLLER_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `bar`: the bar and the clip under it.
   * - `grips`, `strap`: each its own.
   */
  export type Colored = "bar" | "grips" | "strap";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.wristRoller;

  /** One wrist roller. Lengths are in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `wristRoller` when absent. */
    id?: string;

    /** The bar from end to end. */
    length: number;

    /** Diameter of a grip. */
    diameter: number;

    /** Length of a grip, from either end. */
    hand: number;

    /** Diameter the strap winds at between the grips. */
    core: number;

    /** The strap run out, from the bar's axis to the clip. */
    strap: number;

    /** Thickness of the strap. */
    cord: number;

    /** Length of the clip. */
    clip: number;

    /** The whole roller without a load, kilograms. */
    mass: number;
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 0.3937,
    diameter: 0.0508,
    hand: 0.1524,
    core: 0.04,
    strap: 1.4859,
    cord: 0.01,
    clip: 0.06,
    mass: 3.18,
  } as const;

  /** A wrist roller that is one part, each size as {@link IParams} describes it. */
  export interface IPartParams
    extends
      Readonly<
        Partial<Record<Exclude<Dimension, "mass" | "middle" | "rise">, PartMeasure>>
      > {
    /** The whole roller without a load, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the bar and the clip; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a wrist roller as one part, `base` at the middle of the bar, which runs along `X`.
   *
   * The sites are `leftGrip`, `rightGrip` and `load`, the end of the clip that a load hangs
   * from. The control `turn` winds the strap up, degrees, and `raise` follows it, metres.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWristRollerPart(params);
  }
}
