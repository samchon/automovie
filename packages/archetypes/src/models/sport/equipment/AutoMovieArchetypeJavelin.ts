import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { JAVELIN_BANDS } from "../../../internal/sport-implements/JAVELIN_BANDS";
import { JAVELIN_REFERENCE } from "../../../internal/sport-implements/JAVELIN_REFERENCE";
import { JAVELIN_UNITS } from "../../../internal/sport-implements/JAVELIN_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createJavelinArchetype } from "../../../internal/sport-implements/createJavelinArchetype";
import { declareJavelinPart } from "../../../internal/sport-parts/declareJavelinPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a javelin for competition. */
export namespace AutoMovieArchetypeJavelin {
  /**
   * The categories:
   *
   * - `men`: the men's javelin, 800 g.
   * - `women`: the women's javelin, 600 g.
   */
  export type Kind = "men" | "women";

  /**
   * The affordance ids:
   *
   * - `grip`: the cord over the centre of gravity, taken from `-Z`.
   * - `tip`: the tip, its `+Y` out of the javelin.
   */
  export type Affordance = "grip" | "tip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the point to the tail.
   * - `diameter`: the shaft's, at its thickest.
   * - `balance`: the centre of gravity's distance from the point.
   * - a {@link Shape}.
   */
  export type Dimension = Shape | "length" | "diameter" | "balance";

  /**
   * The figures that are the reference's unless the author states them, metres
   * unless stated:
   *
   * - `mass`: kilograms; the reference is the least that the rule admits.
   * - `cordWidth`: the grip's width along the shaft.
   * - `headLength`: the metal head's.
   * - `tip`, `end`: the diameters of the point and of the tail's end.
   * - `nose`, `headEnd`, `front`: the diameter as a share of the thickest, 0.15 m
   *   from the point, at the head's end and midway to the centre of gravity.
   * - `rear`, `tail`: the same midway from there to the tail and 0.15 m from it.
   */
  export type Shape =
    | "mass"
    | "cordWidth"
    | "headLength"
    | "tip"
    | "nose"
    | "headEnd"
    | "front"
    | "rear"
    | "tail"
    | "end";

  /** What such a figure is, by category, where the author states none. */
  export const REFERENCE = {
    men: { ...JAVELIN_REFERENCE.men, cordThickness: 0.003 },
    women: { ...JAVELIN_REFERENCE.women, cordThickness: 0.003 },
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `head`, `shaft`: the metal point and the shaft to its tail.
   * - `cord`: the grip.
   */
  export type Colored = "head" | "shaft" | "cord";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.javelin;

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
    cordThickness: number;
    /** Whose rules it keeps; its author's own where absent, who then states its sizes. */
    kind?: Kind;

    /** The model's id, unique in a scene; `javelin` when absent. */
    id?: string;
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = JAVELIN_UNITS;

  /** The band of each free dimension, by category. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = JAVELIN_BANDS;

  /**
   * A competition javelin, the men's or the women's.
   *
   * It stands on its point at the origin, the shaft straight up along `+Y` to
   * its tail. `grip` is the cord binding over the centre of gravity, where the
   * throwing hand closes, taken from `-Z`; `tip` the metal tip, its `+Y`
   * running out of the javelin, which the throw leads with and the landing
   * plants.
   *
   * Use `detail: "high"` for the turns of the cord grip.
   *
   * @param params The category and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeJavelin.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJavelin.Affordance,
    AutoMovieArchetypeJavelin.Dimension
  > {
    const { detail, ...javelin } = params;
    return dressModel(
      createJavelinArchetype(javelin, seed),
      detail,
      SPORT_DRESSES.javelin,
    );
  }

  /** A javelin that is one part, its sizes in metres and its profile in shares. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Whose rules it keeps; `men` when absent. */
    readonly kind?: Kind;

    /** How far the cord stands out of the shaft. */
    readonly cordThickness?: PartMeasure;
    readonly massKg?: PartMeasure;

    /** What the shaft is made of; its head is steel. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a javelin as one part that stands with its point on `base`.
   *
   * `grip` is the cord, taken from `-Z`, and `tip` the point, `+Y` down out of it. `balance`
   * says where the shaft is thickest and carries its grip; the head, the shaft and the tail
   * take fixed shares of the weight, by which the whole balances close to it.
   *
   * @param params The category and the sizes; each is the middle of its rule when absent, and
   *   the mass the least that the rule admits.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJavelinPart(params);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men: true,
      women: true,
    }),
  } as const;
}
