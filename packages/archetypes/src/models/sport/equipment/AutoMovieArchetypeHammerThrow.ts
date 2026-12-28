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
import { HAMMER_THROW_BANDS } from "../../../internal/sport-implements/HAMMER_THROW_BANDS";
import { HAMMER_THROW_REFERENCE } from "../../../internal/sport-implements/HAMMER_THROW_REFERENCE";
import { HAMMER_THROW_UNITS } from "../../../internal/sport-implements/HAMMER_THROW_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createHammerThrowArchetype } from "../../../internal/sport-implements/createHammerThrowArchetype";
import { declareHammerThrowPart } from "../../../internal/sport-parts/declareHammerThrowPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares the hammer of the hammer throw, a metal head on a wire. */
export namespace AutoMovieArchetypeHammerThrow {
  /**
   * The categories:
   *
   * - `men`: the men's hammer, 1215 mm long and 7.26 kg unless stated.
   * - `women`: the women's hammer, 1195 mm long and 4 kg unless stated.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `grip`: the handle, a bar along `X` taken from above.
   * - `head`: the head's centre, its `+Y` along the wire away from the handle.
   */
  export type Affordance = "grip" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: the head's.
   * - `handleDiameter`, `handleWidth`: the grip's thickness and length.
   * - `wireDiameter`: the wire's, for which the rule asks 3 mm.
   * - a {@link Shape}.
   */
  export type Dimension =
    | Shape
    | "diameter"
    | "handleDiameter"
    | "handleWidth"
    | "wireDiameter";

  /**
   * The figures that are the reference's unless the author states them, metres
   * unless stated:
   *
   * - `length`: from the head's bottom to the grip's inside; the reference is the
   *   greatest that the rule admits.
   * - `mass`: kilograms; the reference is the least that the rule admits.
   * - `handleDepth`: from the grip's inside to the loop at the wire's end.
   * - `braceDiameter`: of the two bars that join them.
   */
  export type Shape = "length" | "mass" | "handleDepth" | "braceDiameter";

  /** What such a figure is, by category, where the author states none. */
  export const REFERENCE = {
    men: {
      ...HAMMER_THROW_REFERENCE.men,
      handleDiameter: 0.012,
      handleWidth: 0.11,
      wireDiameter: 0.003,
    },
    women: {
      ...HAMMER_THROW_REFERENCE.women,
      handleDiameter: 0.012,
      handleWidth: 0.11,
      wireDiameter: 0.003,
    },
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `head`, `wire`, `handle`: each its own.
   */
  export type Colored = "head" | "wire" | "handle";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.hammerThrow;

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
    handleDiameter: number;
    handleWidth: number;
    wireDiameter: number;
    /** Whose rules it keeps; its author's own where absent, who then states its sizes. */
    kind?: Kind;

    /** The model's id, unique in a scene; `hammerThrow` when absent. */
    id?: string;
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HAMMER_THROW_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HAMMER_THROW_BANDS;

  /**
   * A competition hammer of the hammer throw, the men's or the women's: a metal
   * head on a steel wire with a two-hand handle. The wire is the rule's single
   * straight length of spring steel, so the hammer is one stiff thing.
   *
   * It stands on its head with the wire straight up along `+Y`, the handle
   * level along `X` at the top. `grip` is the grip both hands close on;
   * `head` the ball's centre, its `+Y` out along the wire's line away from the
   * handle, the end a swing whirls.
   *
   * Use `detail: "high"` for the socket of the swivel in the head and a shaped handle.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHammerThrow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammerThrow.Affordance,
    AutoMovieArchetypeHammerThrow.Dimension
  > {
    const { detail, ...hammer } = params;
    return dressModel(
      createHammerThrowArchetype(hammer, seed),
      detail,
      SPORT_DRESSES.hammerThrow,
    );
  }

  /** A hammer that is one part, its sizes in metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Whose rules it keeps; `men` when absent. */
    readonly kind?: Kind;

    /** The whole hammer, kilograms, of which the steel wire and handle take their own weight. */
    readonly massKg?: PartMeasure;

    /** What the head is made of. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the head in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a throwing hammer as one part that stands with its head on `base`, the wire
   * straight up.
   *
   * Both hands close on `grip` along `X`. `head` is the ball's centre and `tip` its far end,
   * each `+Y` out along the wire's line away from the handle.
   *
   * @param params The category and the sizes; those of {@link REFERENCE} when absent, and the
   *   middle of the rule for the head.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHammerThrowPart(params);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men: true,
      women: true,
    }),
  } as const;
}
