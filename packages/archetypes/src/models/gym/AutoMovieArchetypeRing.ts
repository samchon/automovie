import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareRingPart } from "../../internal/gym-parts/declareRingPart";
import { RING_UNITS } from "../../internal/suspended-apparatus/RING_UNITS";
import { SUSPENDED_COLORS } from "../../internal/suspended-apparatus/SUSPENDED_COLORS";
import { SUSPENDED_DRESSES } from "../../internal/suspended-apparatus/SUSPENDED_DRESSES";
import { createRingArchetype } from "../../internal/suspended-apparatus/createRingArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A boxing, kickboxing or wrestling ring: a raised canvas inside ropes on four posts. */
export namespace AutoMovieArchetypeRing {
  /**
   * A boxing or kickboxing ring: a square raised platform with a corner post at
   * each corner and ropes along its four sides, their corners tied to the posts.
   *
   * The platform stands on the floor centred over the origin, its square along
   * `X` and `Z`. `canvas` is the floor inside the ropes; each side's top rope
   * (`northRope` along `+Z`'s side, `southRope`, `eastRope` along `+X`'s,
   * `westRope`) is a bar a fighter leans on or a hand takes, its `+Y` toward
   * the ring's middle; `corner<n>` is the top of each post, counted round from
   * `+X +Z`.
   *
   * With a stated `give` the ropes yield. The channels `northRope1Sag` to
   * `westRope4Sag`, one for each rope and counted as `levels` are, say how many metres
   * the middle of a rope lies outward from its place at rest, and the staging sets them.
   *
   * Use `detail: "high"` for the canvas drawn over the deck's edge, capped posts and
   * padded ropes between turnbuckles. Ropes that give stay plain.
   *
   * @param params The ring's posts and mass, and any size other than the guide's.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRing.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRing.Affordance,
    AutoMovieArchetypeRing.Dimension
  > {
    const { detail, ...ring } = params;
    return dressModel(
      createRingArchetype(ring, seed),
      detail,
      SUSPENDED_DRESSES.ring,
    );
  }

  /**
   * The affordance ids:
   *
   * - `canvas`: the floor inside the ropes, facing up.
   * - `northRope`, `southRope`, `eastRope`, `westRope`: each side's top rope, a
   *   bar, `+Y` toward the middle.
   * - `corner1` to `corner4`: the posts' tops, counted round from `+X +Z`.
   */
  export type Affordance =
    | "canvas"
    | "northRope"
    | "southRope"
    | "eastRope"
    | "westRope"
    | "corner1"
    | "corner2"
    | "corner3"
    | "corner4";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `size`: the square inside the ropes.
   * - `platform`: the canvas's height above the floor.
   * - `topRope`: the top rope above the canvas.
   * - `postDiameter`: a corner post's.
   * - `apron`: the deck beyond the ropes on each side.
   * - `postInset`: from the deck's edge in to each post's axis, no more than
   *   `apron`; as much as `apron` puts the posts at the ropes' corners.
   * - `rope`: a rope's thickness.
   * - `give`: how far the middle of a rope goes outward at most under what leans on it.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "size" | "platform" | "topRope" | "postDiameter" | "apron" | "postInset" | "rope" | "give" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RING_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `platform`, `ropes`: each its own.
   * - `posts`: the corner posts and what ties the ropes to them.
   */
  export type Colored = "platform" | "posts" | "ropes";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SUSPENDED_COLORS.ring;

  /**
   * The parameters. A size left out is that of the AIBA's guide to ring makers: 6.1 m
   * inside the ropes, the canvas 1 m high with an apron of 85 cm, the posts 35 cm in
   * from its edge and ropes of 4 cm at 40, 70, 100 and 130 cm.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    postDiameter: number;
    mass: number;

    /** Greatest give of each rope's middle, metres; absent, the ropes stay straight. */
    give?: number;

    /**
     * Each rope's height above the canvas, metres; the guide's four when absent.
     * With a `topRope` they are spread as shares of it.
     *
     * @minItems 1
     */
    levels?: readonly number[];

    /** The model's id, unique in a scene; `ring` when absent. */
    id?: string;
  }

  /** Every size is stated or the guide's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** Reference post diameter and mass in metres and kilograms. */
  export const REFERENCE = { postDiameter: 0.1, mass: 1100 } as const;

  /** A ring that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /**
     * Each rope's height above the canvas, metres; the guide's four when absent. With a
     * `topRope` they are spread as shares of it.
     *
     * @minItems 1
     */
    readonly levels?: readonly number[];

    /** The whole ring, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of all of it; `composite` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a ring as one part that stands on the floor over `base`, its square along `X` and
   * `Z`.
   *
   * It has the sites of {@link Affordance}. With a `give` the control `<side>Rope<n>Sag`, `n`
   * counted as `levels` are, says how many metres the middle of a rope lies outward from its
   * place at rest, and the site of a top rope goes along.
   *
   * @param params The sizes and the weight; those of the guide and of {@link REFERENCE} when
   *   absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRingPart(params);
  }
}
