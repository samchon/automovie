import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { BALANCE_COLORS } from "../../internal/balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../../internal/balance-apparatus/BALANCE_DRESSES";
import { TIGHTROPE_UNITS } from "../../internal/balance-apparatus/TIGHTROPE_UNITS";
import { createTightrope } from "../../internal/balance-apparatus/createTightrope";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareTightropePart } from "../../internal/gym-parts/declareTightropePart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A tightrope, high wire or slackline between two posts. */
export namespace AutoMovieArchetypeTightrope {
  /**
   * A tightrope or slackline: a wire stretched level between two anchor posts.
   *
   * It stands on the floor with the middle of its span at the origin, the wire
   * along `X`. `bar` is the wire's middle, on its axis, `+Y` up: a walker
   * stands on it anywhere along its length (`lineWalk`, which also takes the
   * sag its load gives it).
   *
   * With a stated `sag`, the channel `wireSag` says how many metres the middle of
   * the wire lies below its place at rest. The staging sets it. The lowest place is
   * always the middle, wherever the walker stands.
   *
   * Use `detail: "high"` for capped posts.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTightrope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTightrope.Affordance,
    AutoMovieArchetypeTightrope.Dimension
  > {
    const { detail, ...rope } = params;
    return dressModel(
      createTightrope(rope, seed),
      detail,
      BALANCE_DRESSES.tightrope,
    );
  }

  /**
   * The affordance ids: `bar`, the wire's middle on its axis, `+Y` up, stood on
   * from above, and `wireSag`, the sag channel when `sag` is stated.
   */
  export type Affordance = "bar" | "wireSag";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the wire above the floor.
   * - `span`: between the two posts, walked from end to end.
   * - `diameter`: the wire's thickness.
   * - `postRadius`: a post's radius.
   * - `overhang`: a post's head above the wire.
   * - `mass`: kilograms.
   * - `sag`: how far the wire's middle goes down at most under its walker.
   */
  export type Dimension = "height" | "span" | "diameter" | "postRadius" | "overhang" | "mass" | "sag";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TIGHTROPE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `wire`, `posts`: each its own.
   */
  export type Colored = "wire" | "posts";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BALANCE_COLORS.tightrope;

  /** Measurements of one specimen. */
  export interface IParams
    extends
      Record<Exclude<Dimension, "sag">, number>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Greatest sag of the wire's middle, metres; absent, the wire stays straight. */
    sag?: number;
    /** The model's id, unique in a scene; `tightrope` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 1.2,
    span: 8,
    diameter: 0.022,
    postRadius: 0.06,
    overhang: 0.1,
    mass: 87,
  } as const;

  /** A tightrope that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole apparatus, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of all of it; `steel` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a tightrope as one part that stands on the floor over `base`, the wire along `X`
   * and its middle at the site `bar`.
   *
   * The control `wireSag` of one with a `sag` says how many metres that middle lies under its
   * place at rest.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTightropePart(params);
  }
}
