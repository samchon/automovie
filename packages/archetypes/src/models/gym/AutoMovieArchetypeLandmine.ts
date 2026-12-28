import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareLandminePart } from "../../internal/gym-parts/declareLandminePart";
import { LANDMINE_UNITS } from "../../internal/strength-equipment/LANDMINE_UNITS";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createLandmine } from "../../internal/strength-equipment/createLandmine";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A pivot on the floor that holds one end of a barbell. */
export namespace AutoMovieArchetypeLandmine {
  /**
   * Declares one landmine standing on the floor over the origin.
   *
   * The barbell's `leftEnd` or `rightEnd` is set in `sleeve`, and the bar then runs
   * toward `-Z`, where the lifter stands and faces `+Z`. The bar swings to
   * either side, rises and turns about its own axis. A higher `pivot` makes the
   * kind that hangs on a rack's post.
   *
   * Use `detail: "high"` for a floor plate with broken edges and a sleeve with eased rims.
   *
   * @param params The landmine's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLandmine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLandmine.Affordance,
    AutoMovieArchetypeLandmine.Dimension
  > {
    const { detail, ...landmine } = params;
    return dressModel(
      createLandmine(landmine, seed),
      detail,
      STRENGTH_DRESSES.landmine,
    );
  }

  /**
   * The affordance ids:
   *
   * - `swing`: the tube about the upright axis, degrees to either side. A positive
   *   turn takes the bar's far end toward `-X`.
   * - `lift`: the tube about its level pin, degrees; 0 is level, a positive turn
   *   raises the far end and a negative one lowers it to the floor.
   * - `spin`: the bar about its own axis, without limit.
   * - `sleeve`: the closed end of the tube, `+Y` into it, as the end of a bar meets
   *   it.
   */
  export type Affordance = "swing" | "lift" | "spin" | "sleeve";

  /** Every dimension, described at the parameters. */
  export type Dimension =
    | "plate" | "plateThickness" | "pivot" | "stem" | "arm"
    | "bore" | "outer" | "depth" | "swing" | "raise" | "lower" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LANDMINE_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `base`: the plate and its post.
   * - `arm`: the arm and the tube that takes the bar.
   */
  export type Colored = "arm" | "base";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.landmine;

  /** One landmine. Lengths are in metres and angles in degrees. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `landmine` when absent. */
    id?: string;

    /** Side of the square plate it stands on. */
    plate: number;

    /** Thickness of the plate. */
    plateThickness: number;

    /** From the floor to the pin the tube rises on. */
    pivot: number;

    /** Diameter of the post and of the arm. */
    stem: number;

    /** From the pin to the closed end of the tube. */
    arm: number;

    /** Inner diameter of the tube, which a bar's sleeve goes into. */
    bore: number;

    /** Outer diameter of the tube. */
    outer: number;

    /** How deep a bar goes in. */
    depth: number;

    /** Greatest swing to either side. */
    swing: number;

    /** Greatest angle of the bar above level. */
    raise: number;

    /** Greatest angle of the bar below level. */
    lower: number;

    /** The whole landmine, kilograms. */
    mass: number;
  }

  /** Reference measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    plate: 0.3,
    plateThickness: 0.01,
    pivot: 0.09,
    stem: 0.03,
    arm: 0.06,
    bore: 0.0508,
    outer: 0.06,
    depth: 0.254,
    swing: 80,
    raise: 90,
    lower: 5,
    mass: 4.08,
  } as const;

  /** A landmine that is one part, each size and travel as {@link IParams} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole landmine, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of all of it; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a landmine as one part that stands on the floor over `base`.
   *
   * The end of a bar goes into the site `sleeve`, and the bar runs from there toward `-Z`. The
   * controls `swing`, `lift` and `spin` move it as {@link Affordance} says.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLandminePart(params);
  }
}
