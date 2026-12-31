import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/gym/animal-parts/PartMeasure";

import { declareClimbingRopePart } from "../../internal/templates/gym/gym-parts/declareClimbingRopePart";
import { CLIMBING_ROPE_UNITS } from "../../internal/templates/gym/suspended-apparatus/CLIMBING_ROPE_UNITS";
import { SUSPENDED_COLORS } from "../../internal/templates/gym/suspended-apparatus/SUSPENDED_COLORS";

/** A thick rope hung from overhead that a body climbs or swings on: a gym rope or a fast rope. */
export namespace AutoMovieArchetypeClimbingRope {
  /**
   * The affordance ids:
   *
   * - `line`: the hanging rope's middle on its axis, `+X` up the rope.
   * - `anchor`: the place overhead where the rope is fast, `+Y` up.
   * - `swing`: the hinge at the anchor about `X`, positive as the end goes toward
   *   `-Z`, degrees; only on a straight rope that ends above the floor.
   * - `sway`: the hinge about `Z` at the same place, positive toward `+X`.
   */
  export type Affordance = "line" | "anchor" | "swing" | "sway";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `anchor`: the anchor above the floor.
   * - `length`: the whole rope below the anchor.
   * - `diameter`: the rope's thickness.
   * - `mass`: the rope's, kilograms.
   */
  export type Dimension = "anchor" | "length" | "diameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CLIMBING_ROPE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `rope`: all of it.
   */
  export type Colored = "rope";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SUSPENDED_COLORS.climbingRope;

  /** Measurements of one specimen. */
  export interface IParams
    extends Record<Dimension, number> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** What was measured of the whole rope's section; absent, the rope stays straight. */
    matter?: IAutoMovieModelLine.IMatter;
    /** The model's id, unique in a scene; `climbingRope` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    anchor: 5,
    length: 4,
    mass: 3.6,
    diameter: 0.04,
  } as const;

  /** A climbing rope as one part, metres and kilograms. */
  export interface IPartParams {
    readonly anchor?: PartMeasure;
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    /** What was measured of the whole rope's section; absent, the rope stays straight. */
    readonly matter?: IAutoMovieModelLine.IMatter;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a climbing rope hanging from its overhead `anchor` along `+Y`.
   *
   * Exposes `anchor`, `line`, and `swing`/`sway` hinges when clear of the floor.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareClimbingRopePart(params);
  }
}
