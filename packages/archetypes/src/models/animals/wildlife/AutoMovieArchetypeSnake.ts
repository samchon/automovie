import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { SNAKE_BANDS } from "../../../internal/snake-geometry/SNAKE_BANDS";
import { SNAKE_BUILD } from "../../../internal/snake-geometry/SNAKE_BUILD";
import { SNAKE_COLORS } from "../../../internal/snake-geometry/SNAKE_COLORS";
import { SNAKE_UNITS } from "../../../internal/snake-geometry/SNAKE_UNITS";
import { declareSnake } from "../../../internal/snake-geometry/declareSnake";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareSnakePart } from "../../../internal/animal-parts/declareSnakePart";

/** Constructs a corn-snake-sized snake whose body the serpentine law bends. */
export namespace AutoMovieArchetypeSnake {
  /**
   * A corn snake (Pantherophis guttatus) lying straight on the floor, its
   * snout at the origin and its body along `-Z`, as the chain wave laws read
   * a body: head at the origin, `+Z` ahead.
   *
   * The body is one link between each two of the stated `radii`, so one fewer than
   * there are radii, all of equal length. The head's link rides the model's root; each later link hangs on a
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
    AutoMovieArchetypeSnake.DrawKey
  > {
    return declareSnake(params, seed);
  }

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

  /** Measurements and structural counts checked by the model draw. */
  export type DrawKey = Dimension | "stations";

  /** The model id and any fixed length. */
  export interface IParams
    extends
      Partial<Record<DrawnDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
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

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `head`: the head.
   * - `body`: the body behind it.
   */
  export type Colored = "head" | "body";

  /** What a snake is made to, beside its measures. */
  export interface IBuild {
    /** The turn of each hinge to either side, degrees. */
    bend: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = SNAKE_BUILD;

  /** The authored colors of the snake whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SNAKE_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<
    Record<DrawKey, AutoMovieModelUnit>
  > = SNAKE_UNITS;

  /** The corn snake's length band, with its source. */
  export const BANDS: Readonly<
    Record<DrawnDimension, IAutoMovieModelBand>
  > = SNAKE_BANDS;

  /** Reference mass and body radii in kilograms and metres. */
  export const REFERENCE = {
    mass: 0.45,
    headRadius: 0.012,
    radii: [
      0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013,
      0.013, 0.008, 0.002,
    ],
  } as const;

  /** Parameters for the pure declarative snake part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly headRadius?: PartMeasure;
    readonly radii?: readonly PartMeasure[];
    readonly bend?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable snake part assembly as a serpentine articulated chain. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSnakePart(params, REFERENCE);
  }
}
