import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareClimbingRopePart } from "../../internal/gym-parts/declareClimbingRopePart";
import { CLIMBING_ROPE_UNITS } from "../../internal/suspended-apparatus/CLIMBING_ROPE_UNITS";
import { SUSPENDED_COLORS } from "../../internal/suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../../internal/suspended-apparatus/SUSPENDED_DRESSES";
import { createClimbingRope } from "../../internal/suspended-apparatus/createClimbingRope";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A thick rope hung from overhead that a body climbs or swings on: a gym rope or a fast rope. */
export namespace AutoMovieArchetypeClimbingRope {
  /**
   * A climbing rope hanging from an overhead anchor, as in a gym or from a
   * hovering helicopter's boom.
   *
   * It hangs above the origin along `+Y`, its anchor `anchor` metres up and its
   * free end `length` below that. What of a longer rope does not hang lies on the
   * floor toward `+Z`. `line` is the middle of the hanging rope on its axis, its
   * `+X` along the rope pointing up to the anchor, with the hanging length and
   * the radius: a climber grips and locks the feet anywhere along it.
   *
   * With its `matter` the rope is a limp cord that hangs from `anchor`, bends under a
   * climber and lays its tail on the floor. Without it the rope stays straight, and one
   * that ends above the floor swings about its anchor by `swing` and `sway`.
   *
   * Use `detail: "high"` for the cord wound round both ends of a straight rope.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeClimbingRope.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClimbingRope.Affordance,
    AutoMovieArchetypeClimbingRope.Dimension
  > {
    const { detail, ...rope } = params;
    return dressModel(
      createClimbingRope(rope, seed),
      detail,
      SUSPENDED_DRESSES.climbingRope,
    );
  }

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
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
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
