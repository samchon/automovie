import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { WATER_POLO_BALL_BANDS } from "../../../internal/ball-equipment/WATER_POLO_BALL_BANDS";
import{ WATER_POLO_BALL_COLOR } from "../../../internal/ball-equipment/WATER_POLO_BALL_COLOR";
import { WATER_POLO_BALL_UNITS } from "../../../internal/ball-equipment/WATER_POLO_BALL_UNITS";
import { WATER_POLO_BALL_WOMEN } from "../../../internal/ball-equipment/WATER_POLO_BALL_WOMEN";
import { createWaterPoloBallArchetype } from "../../../internal/ball-equipment/createWaterPoloBallArchetype";
import { detailBall } from "../../../internal/ball-equipment/detailBall";
import { declareWaterPoloBallPart } from "../../../internal/sport-parts/declareWaterPoloBallPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The ball of water polo, in the men's or the women's size. */
export namespace AutoMovieArchetypeWaterPoloBall {
  /**
   * A single water polo ball of the men's or the women's regulation size, or of
   * its author's own. The sphere's origin is its physical centre. That point is available to the
   * single-hand ball-custody and shot-resolution owners. The prop models the
   * ball's shape and mass for staging.
   *
   * Use `detail: "high"` for the channels between its panels.
   *
   * @param params Scene identity and optional regulation dimensions.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWaterPoloBall.Affordance,
    AutoMovieArchetypeWaterPoloBall.Dimension
  > {
    const { detail, ...ball } = params;
    return detailBall(
      createWaterPoloBallArchetype(ball, seed),
      "waterPolo",
      detail,
    );
  }

  /* Physical circumference and mass and the spherical grip sites. */
  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre at the model's origin, an unrotated frame where
   *   one hand palms the ball in a power grip round its whole diameter. A
   *   player holds, throws and catches the ball with one hand here, and any
   *   turn is the same grasp.
   * - `top`: the ball's highest point, one radius above its centre, an unrotated
   *   frame with `+Y` up.
   */
  export type Affordance = "grip" | "top";
  /**
   * The ball's circumference, its weight and how thick its wall is, and its
   * diameter, which the compiler finds from the circumference.
   */
  export type Dimension = "circumference" | "diameter" | "mass" | "wall";
  /** The authored color of a water polo ball. */
  export const COLOR: string = WATER_POLO_BALL_COLOR;

  /** Scene identity, whose sizes the ball has and any of them fixed. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "diameter">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene subject id. */
    id?: string;

    /**
     * Whose sizes: the rule's, or those of the author's own `specimen`, which
     * states each of them; `published` when absent.
     */
    sizes?: "published" | "specimen";

    /** Whose game the regulation ball is of; `men` when absent, none for a specimen. */
    game?: "men" | "women";

    /** Its colour, `#rrggbb`; an authored yellow when absent. */
    color?: string;
  }
  /** Units of the cited regulation dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WATER_POLO_BALL_UNITS;
  /** Regulation circumference and mass of the men's ball. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    WATER_POLO_BALL_BANDS;
  /** Regulation circumference and mass of the women's ball. */
  export const WOMEN_BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    WATER_POLO_BALL_WOMEN;

  /** The ball of one game, metres and kilograms. */
  export interface IPartParams {
    /** Whose game the regulation ball is of; `men` when absent. */
    readonly game?: "men" | "women";
    readonly circumference?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** Surface of the ball in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a water polo ball as one part that rests with its lowest point on `base`.
   *
   * `grip` is its centre and `top` its highest point. A ball that floats is placed by `grip`.
   *
   * @param params The game and the sizes; each is the middle of its rule when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWaterPoloBallPart(params);
  }
}
