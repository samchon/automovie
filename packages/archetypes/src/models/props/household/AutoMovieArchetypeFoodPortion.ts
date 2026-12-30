import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { createFoodPortionArchetype } from "../../../internal/handheld-accessories/createFoodPortionArchetype";
import { declareFoodPortionPart } from "../../../internal/household-parts/declareFoodPortionPart";

/** A plated portion of food: a steak, a piece cut from it or a morsel. */
export namespace AutoMovieArchetypeFoodPortion {
  /**
   * A plated portion of food: a steak cut at the table, a bite-sized piece of
   * it, or a morsel taken with chopsticks or a serving spoon.
   *
   * The portion is a slab standing on its underside at the origin, its width
   * along `X`. `top` is its upper face, the surface a knife saws and a fork's
   * tines pin, facing `+Y`; `rest` is the underside, the socket set on a plate;
   * `pick` is the centre of its upper face, where a fork's tines or chopstick
   * tips take it.
   *
   * @param params Source location, kind, own sizes and optional scene id.
   * @returns The portion declaration and its contacts in metres.
   */
  export function create(
    params: AutoMovieArchetypeFoodPortion.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFoodPortion.Affordance,
    AutoMovieArchetypeFoodPortion.Dimension
  > {
    return createFoodPortionArchetype(params);
  }

  /**
   * The kinds:
   *
   * - `steak`: a whole steak cut at the table.
   * - `piece`: a bite-sized piece cut from it.
   * - `morsel`: a morsel taken with chopsticks or a serving spoon.
   */
  export type Kind = "steak" | "piece" | "morsel";

  /** Every kind. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    steak: true,
    piece: true,
    morsel: true,
  });

  /**
   * The affordance ids. The portion is a slab standing on its underside at the
   * origin, its width along `X`, and each frame is unrotated with `+Y` up:
   *
   * - `top`: the upper face at the portion's height, the surface a knife saws and
   *   a fork's tines pin, its width along `X` by its depth along `Z`.
   * - `rest`: the underside at the origin, the socket set down on a plate.
   * - `pick`: the centre of the upper face, a socket where a fork's tines or
   *   chopstick tips take the portion.
   */
  export type Affordance = "top" | "rest" | "pick";

  /** The width, the height, the depth and the mass. */
  export type Dimension = keyof ISize;

  /** Source location, kind and scene id. */
  export interface IParams {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Which portion. */
    kind: Kind;

    /** Sizes that differ from the kind's estimated ones. */
    fixed?: Readonly<Partial<ISize>>;

    /** The food's colour, as `#rrggbb`; the kind's when absent. */
    color?: string;

    /** How deep the food gives under measured loads; absent, it is firm. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;
  }

  /** A portion's size, metres and kilograms. */
  export interface ISize {
    /** The portion's width along `X`, metres. */
    width: number;

    /** The portion's height along `Y`, metres. */
    height: number;

    /** The portion's depth along `Z`, metres. */
    depth: number;

    /** The portion's mass, kilograms. */
    mass: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of a portion. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Measured indentation of the food. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** A whole steak when absent. */
    readonly kind?: Kind;

    /** Mass, kilograms. Absent, the kind has its estimated mass and any other size weighs as much as water. */
    readonly kg?: number;

    /** Its color, as `#rrggbb`; an authored one of its kind when absent. */
    readonly color?: string;
  }

  /**
   * Declare a portion of food lying on the origin.
   *
   * It has `top`, `pick` at the middle of it, and `rest`, its underside.
   *
   * @param params What differs from the kind's estimated sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFoodPortionPart(params);
  }
}
