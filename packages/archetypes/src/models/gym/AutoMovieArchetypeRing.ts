import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { RING_BANDS } from "../../internal/suspended-apparatus/RING_BANDS";
import { RING_GUIDE } from "../../internal/suspended-apparatus/RING_GUIDE";
import { RING_UNITS } from "../../internal/suspended-apparatus/RING_UNITS";
import { createRingArchetype } from "../../internal/suspended-apparatus/createRingArchetype";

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
   * @param params Measurements and source for one apparatus.
   * @param seed Selects any unspecified catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRing.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRing.Affordance,
    AutoMovieArchetypeRing.Dimension
  > {
    return createRingArchetype(params, seed);
  }

  /** The apron beyond the ropes on each side, metres: the AIBA guide's 85 cm. */
  export const APRON: number = RING_GUIDE.apron;

  /** The ropes' thickness, metres: the AIBA guide's 4 cm, without the cover. */
  export const ROPE: number = RING_GUIDE.rope;

  /** The ropes on each side: the AIBA guide's four. */
  export const ROPES: number = RING_GUIDE.levels.length;

  /**
   * The ropes' heights above the canvas, metres: the AIBA guide's 40, 70, 100
   * and 130 cm, scaled with the drawn top rope.
   */
  export const LEVELS: readonly number[] = RING_GUIDE.levels;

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

  /** Measurements of the installed apparatus. */
  export interface IParams extends Partial<Record<Dimension, number>> {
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

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    RING_BANDS;
}
