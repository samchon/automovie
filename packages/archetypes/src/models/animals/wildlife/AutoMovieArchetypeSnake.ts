import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SNAKE_BANDS } from "../../../internal/snake-geometry/SNAKE_BANDS";
import { SNAKE_BUILD } from "../../../internal/snake-geometry/SNAKE_BUILD";
import { SNAKE_SEGMENTS } from "../../../internal/snake-geometry/SNAKE_SEGMENTS";
import { SNAKE_UNITS } from "../../../internal/snake-geometry/SNAKE_UNITS";
import { declareSnake } from "../../../internal/snake-geometry/declareSnake";

/** Constructs a corn-snake-sized snake whose body the serpentine law bends. */
export namespace AutoMovieArchetypeSnake {
  /**
   * A corn snake (Pantherophis guttatus) lying straight on the floor, its
   * snout at the origin and its body along `-Z`, as the chain wave laws read
   * a body: head at the origin, `+Z` ahead.
   *
   * The body is one link between each two of the stated `radii`, all of equal
   * length. The head's link rides the model's root; each later link hangs on a
   * hinge, `segment1` on, at its joint with the link ahead, about `+Y`, riding
   * the hinge ahead of it. The author supplies the mass, and `sizes: "specimen"`
   * declares a snake of another length than the corn snake's.
   *
   * More radii draw a smoother bend: a body bent to a radius of curvature `r`
   * leaves its links by at most `d` when a link is no longer than
   * `2 * sqrt(2 * d * r)`, the chord of an arc of height `d`.
   *
   * @param params Authored profile in metres, optional total length and build.
   * @param seed Draw the length when it is absent.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSnake.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSnake.Affordance,
    AutoMovieArchetypeSnake.Dimension
  > {
    return declareSnake(params, seed);
  }

  /**
   * The links of a body of thirteen radii, head to tail. A body of other radii
   * has one link fewer than it has radii.
   */
  export const SEGMENTS: number = SNAKE_SEGMENTS;

  /**
   * The hinge ahead of each link but the head's, `segment1` behind the head to
   * the one at the tail's link; each bends the body behind it the build's `bend`
   * either way.
   */
  export type Affordance = `segment${number}`;

  /** Snout to tail tip, metres. */
  export type DrawnDimension = "length";

  /** The drawn length and mass, kilograms. */
  export type Dimension = DrawnDimension | "mass";

  /** The model id and any fixed length. */
  export interface IParams extends Partial<Record<DrawnDimension, number>> {
    /** The source location and scene model id, which defaults to snake. */
    location?: IAutoMovieCompilerLocation;
    id?: string;
    /**
     * Whether the length is the corn snake's published one or a specimen's,
     * which the author states; published when absent.
     */
    sizes?: "published" | "specimen";
    /** Total mass, kilograms. */
    mass: number;
    /** Head radius, metres. */
    headRadius: number;
    /**
     * The body's radii at equal steps from its front to the tail's tip, metres.
     *
     * @minItems 2
     */
    radii: readonly number[];
    /** What the snake is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** What a snake is made to, beside its measures. */
  export interface IBuild {
    /** The turn of each hinge to either side, degrees. */
    bend: number;

    /** The snake's colour. */
    color: string;
  }

  /** One authored build. */
  export const BUILD: Readonly<IBuild> = SNAKE_BUILD;

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SNAKE_UNITS;

  /** The corn snake's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = SNAKE_BANDS;
}
