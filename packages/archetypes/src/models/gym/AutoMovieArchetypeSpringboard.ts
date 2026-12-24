import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SPRINGBOARD_BANDS } from "../../internal/training-apparatus/SPRINGBOARD_BANDS";
import { SPRINGBOARD_UNITS } from "../../internal/training-apparatus/SPRINGBOARD_UNITS";
import { createSpringboardArchetype } from "../../internal/training-apparatus/createSpringboardArchetype";

/** Constructs the springboard archetype from its recipe. */
export namespace AutoMovieArchetypeSpringboard {
  /**
   * A vault's springboard: a board the gymnast lands on with both feet out of
   * the run-up hurdle and takes off from toward the vaulting table.
   *
   * The run goes along `+Z`; the board lies centred on the origin along `Z`. Its
   * deck rises in an arch from the run-up edge to its crest and runs on level,
   * over a base with rows of springs between them. `surface` is the level top
   * about the crest, `+Y` up, where the feet land. `press` turns the deck down
   * about its run-up edge, as a landing does.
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
    return createSpringboardArchetype(params, seed);
  }

  /**
   * The affordance ids: `surface`, the level top about the crest; `press`, the
   * hinge at the run-up edge, positive as the deck goes down, degrees.
   */
  export type Affordance = "surface" | "press";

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

  /** The parameters: the mass, and any figure in place of the norm's. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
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
     * to the crest; two authored rows when absent.
     */
    rows?: readonly number[];

    /** How far the deck turns down on its springs, degrees; authored when absent. */
    press?: number;

    /** The model's id, unique in a scene; `springboard` when absent. */
    id?: string;
  }

  /** The band of each figure. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    SPRINGBOARD_BANDS;
}
