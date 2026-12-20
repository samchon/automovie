import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration } from "@automovie/interface";

import { SNAKE_BANDS } from "../../../internal/snake-geometry/SNAKE_BANDS";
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
   * The body is `SEGMENTS` links of equal length. The head's link rides the
   * model's root; each later link hangs on a hinge, `segment1` to
   * `segment11`, at its joint with the link ahead, about `+Y`, riding the
   * hinge ahead of it. The author supplies the mass.
   *
   * @param params Authored profile in metres and optional total length.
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

  /** The links of the body, head to tail. */
  export const SEGMENTS: number = SNAKE_SEGMENTS;

  /**
   * The hinge ahead of each link but the head's, `segment1` behind the head
   * to `segment11` at the tail's link; each bends the body behind it 90
   * degrees either way.
   */
  export type Affordance = `segment${number}`;

  /** Snout to tail tip, metres. */
  export type DrawnDimension = "length";

  /** The drawn length and mass, kilograms. */
  export type Dimension = DrawnDimension | "mass";

  /** The model id and any fixed length. */
  export interface IParams extends Partial<Record<DrawnDimension, number>> {
    /** The source location and scene model id, which defaults to snake. */
    location: IAutoMovieCompilerLocation;
    id?: string;
    /** Total mass, kilograms. */
    mass: number;
    /** Head and link boundary radii, metres. */
    headRadius: number;
    radii: readonly [
      number, number, number, number, number, number, number,
      number, number, number, number, number, number,
    ];
  }

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SNAKE_UNITS;

  /** The corn snake's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = SNAKE_BANDS;
}
