import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareSpringboardPart } from "../../internal/gym-parts/declareSpringboardPart";
import { SPRINGBOARD_BANDS } from "../../internal/training-apparatus/SPRINGBOARD_BANDS";
import { SPRINGBOARD_UNITS } from "../../internal/training-apparatus/SPRINGBOARD_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createSpringboardArchetype } from "../../internal/training-apparatus/createSpringboardArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** The springboard a gymnast takes off from at the vault. */
export namespace AutoMovieArchetypeSpringboard {
  /**
   * A vault's springboard: a board the gymnast lands on with both feet out of
   * the run-up hurdle and takes off from toward the vaulting table.
   *
   * The run goes along `+Z`; the board lies centred on the origin along `Z`. Its
   * deck rises in an arch from the run-up edge to its crest and runs on level,
   * over a base with rows of springs between them. `top` is the level top
   * about the crest, `+Y` up, where the feet land. `press` turns the deck down
   * about its run-up edge, as a landing does.
   *
   * Use `detail: "high"` for a deck with broken edges on a finished base.
   *
   * @param params Installed mass and any dimension the author states.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSpringboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSpringboard.Affordance,
    AutoMovieArchetypeSpringboard.Dimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createSpringboardArchetype(board, seed),
      detail,
      TRAINING_DRESSES.springboard,
    );
  }

  /**
   * The affordance ids: `top`, the level top about the crest; `press`, the
   * hinge at the run-up edge, positive as the deck goes down, degrees.
   */
  export type Affordance = "top" | "press";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: along `Z`, the run's direction.
   * - `width`: along `X`.
   * - `height`: the top above the floor.
   * - `mass`: kilograms.
   * - `front`: the top's height at the run-up edge.
   * - `crest`: from the run-up edge to where the top reaches its height.
   * - `arch`: how far the top bulges over the straight way there.
   * - `deck`, `base`: the thickness of the deck and of the base.
   * - `baseLength`: the base's length, back from the board's far end.
   * - `spring`: a spring's outer diameter.
   */
  export type Dimension =
    | "length" | "width" | "height" | "mass"
    | "front" | "crest" | "arch" | "deck" | "base" | "baseLength" | "spring";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SPRINGBOARD_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `board`, `base`, `springs`: each its own.
   */
  export type Colored = "springs" | "board" | "base";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.springboard;

  /** The parameters: the mass, and any figure in place of the norm's. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;

    /**
     * Springs in each row across the board; three when absent.
     *
     * @type uint32
     * @minimum 1
     */
    springs?: number;

    /**
     * Where each row of springs stands, as a share of the way from the run-up edge
     * to the crest; two estimated rows when absent.
     */
    rows?: readonly number[];

    /** How far the deck turns down on its springs, degrees; estimated when absent. */
    press?: number;

    /** The model's id, unique in a scene; `springboard` when absent. */
    id?: string;
  }

  /** The band of each figure. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    SPRINGBOARD_BANDS;

  /** Reference springboard mass in kilograms. */
  export const REFERENCE = { mass: 20 } as const;

  /** A springboard that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /**
     * Springs in each row across the board; three when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly springs?: number;

    /** Where each row of springs stands, as {@link IParams} says. */
    readonly rows?: readonly number[];

    /** How far the deck turns down on its springs, degrees; an estimated 5 when absent. */
    readonly press?: PartMeasure;

    /** The whole board, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of the deck and the base; `composite` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a springboard as one part that lies on the floor over `base`, the run-up along
   * `+Z`.
   *
   * The control `press` turns the deck down about its run-up edge, and the site `top` with it.
   *
   * @param params Any figure in place of the middle of the norm's.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSpringboardPart(params);
  }
}
