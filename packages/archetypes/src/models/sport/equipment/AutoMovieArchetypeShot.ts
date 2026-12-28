import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SHOT_BANDS } from "../../../internal/sport-implements/SHOT_BANDS";
import { SHOT_REFERENCE } from "../../../internal/sport-implements/SHOT_REFERENCE";
import { SHOT_UNITS } from "../../../internal/sport-implements/SHOT_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createShotArchetype } from "../../../internal/sport-implements/createShotArchetype";
import { declareShotPart } from "../../../internal/sport-parts/declareShotPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a shot for competition. */
export namespace AutoMovieArchetypeShot {
  /**
   * The categories:
   *
   * - `men`: the men's shot, 110 to 130 mm across and 7.26 kg.
   * - `women`: the women's shot, 95 to 110 mm across and 4 kg.
   */
  export type Kind = "men" | "women";

  /** The affordance ids: `grip`, the shot as a hand holds it, at its centre. */
  export type Affordance = "grip";

  /**
   * The free dimensions:
   *
   * - `diameter`: metres.
   * - `mass`: kilograms; the reference is the least that the rule admits.
   */
  export type Dimension = "diameter" | "mass";

  /** What a shot weighs, by category, where the author states nothing. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<"mass", number>>>
  > = SHOT_REFERENCE;

  /**
   * The parts that have a color of their own:
   *
   * - `shot`: the ball.
   */
  export type Colored = "shot";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.shot;

  /**
   * The parameters: the category, and any free dimension the author states, inside
   * the rule's range or not.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Whose rules it keeps; its author's own where absent, who then states its sizes. */
    kind?: Kind;

    /** The model's id, unique in a scene; `shot` when absent. */
    id?: string;
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SHOT_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SHOT_BANDS;

  /**
   * A competition shot, the men's or the women's.
   *
   * It rests on the floor, its lowest point at the origin and its centre a
   * radius above it. `grip` is the shot as the putting hand holds it, at its
   * centre, its diameter the aperture: the put pushes it from the neck.
   *
   * Use `detail: "high"` for the plug that closes the filling hole.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeShot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShot.Affordance,
    AutoMovieArchetypeShot.Dimension
  > {
    const { detail, ...shot } = params;
    return dressModel(
      createShotArchetype(shot, seed),
      detail,
      SPORT_DRESSES.shot,
    );
  }

  /** A shot that is one part, metres and kilograms. */
  export interface IPartParams {
    /** Whose rules it keeps; `men` when absent. */
    readonly kind?: Kind;
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** Its color, `#rrggbb`; that of {@link COLORS} when absent. */
    readonly color?: string;

    /** Surface of the shot in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a shot as one part that rests with its lowest point on `base`.
   *
   * `grip` is its centre, as the putting hand holds it, and `top` its highest point.
   *
   * @param params The category and the sizes; the diameter is the middle of its rule and the
   *   mass the least that the rule admits when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareShotPart(params);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men: true,
      women: true,
    }),
  } as const;
}
