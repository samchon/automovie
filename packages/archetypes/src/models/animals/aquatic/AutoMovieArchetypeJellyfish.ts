import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { JELLYFISH_BUILD } from "../../../internal/jellyfish-geometry/JELLYFISH_BUILD";
import { JELLYFISH_COLORS } from "../../../internal/jellyfish-geometry/JELLYFISH_COLORS";
import { JELLYFISH_REFERENCE } from "../../../internal/jellyfish-geometry/JELLYFISH_REFERENCE";
import { JELLYFISH_UNITS } from "../../../internal/jellyfish-geometry/JELLYFISH_UNITS";
import { createJellyfishArchetype } from "../../../internal/jellyfish-geometry/createJellyfishArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareJellyfishPart } from "../../../internal/animal-parts/declareJellyfishPart";

/** Declares a jellyfish swimming bell first. */
export namespace AutoMovieArchetypeJellyfish {
  /**
   * Declare a jellyfish: a domed bell with tentacles from its margin and short
   * mouth arms under its middle, each a chain of links that bends.
   *
   * The origin is the centre of the margin and the bell points to `+Z`, the
   * way a pulse drives it. `build` states how many tentacles, arms and links
   * there are and their shares. The rig's channel `contraction` closes the bell
   * from 0 at rest to 1, where it is narrower by the build's `pulse` and higher
   * by its `rise`; the tentacles' roots follow its margin.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the animal is made to.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeJellyfish.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeJellyfish.Affordance,
    AutoMovieArchetypeJellyfish.DrawKey
  > {
    return createJellyfishArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `tentacle1`, `tentacle2` and so on: a tentacle's ball joint at the margin,
   *   from `+X` toward `+Y`; `tentacle1Link2` is the joint between its first
   *   two links.
   * - `arm1`, `arm2` and so on: a mouth arm's, named alike.
   * - `margin1`, `margin2` and so on: the slide that carries `tentacle1` and so on
   *   inward with the bell. It follows `contraction` and takes no motion of its
   *   own.
   *
   * Each limb swings and twists without a limit: a tentacle is soft and has no
   * joint that would stop it. Positive flexion spreads it outward.
   */
  export type Affordance =
    | `margin${number}`
    | `${"tentacle" | "arm"}${number}${"" | `Link${number}`}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `bellDiameter`: the bell at its margin.
   * - `bellHeight`: from the margin to the top of the bell.
   * - `bellWall`: the bell's jelly.
   * - `tentacleLength`: a tentacle.
   * - `mass`: the animal without the water in its bell, kilograms.
   */
  export type Dimension =
    | "bellDiameter"
    | "bellHeight"
    | "bellWall"
    | "tentacleLength"
    | "mass";

  /** Measurements and structural counts checked by the model draw. */
  export type DrawKey = Dimension | "arms" | "armLinks" | "tentacles" | "tentacleLinks";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `jellyfish`. */
    id?: string;

    /** What the animal is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * What has a color of its own:
   *
   * - `bell`: the bell.
   * - `tentacles`: the tentacles.
   * - `arms`: the mouth arms.
   */
  export type Colored = "bell" | "tentacles" | "arms";

  /** What a jellyfish is made to, beside its measurements. */
  export interface IBuild {
    /**
     * How much narrower the bell is when it is closed, a share of its diameter.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    pulse: number;

    /**
     * How high the closed bell is, over its height at rest.
     *
     * @exclusiveMinimum 0
     */
    rise: number;

    /**
     * Its tentacles.
     *
     * @type uint32
     */
    tentacles: number;

    /**
     * The straight links of a tentacle.
     *
     * @type uint32
     * @minimum 1
     */
    tentacleLinks: number;

    /** A tentacle's radius, a share of the bell's wall. */
    tentacleRadius: number;

    /** The tentacles' tips from the middle, a share of the bell's radius. */
    tentacleSpread: number;

    /**
     * Its mouth arms.
     *
     * @type uint32
     */
    arms: number;

    /**
     * The straight links of a mouth arm.
     *
     * @type uint32
     * @minimum 1
     */
    armLinks: number;

    /** A mouth arm's reach behind the margin, a share of a tentacle's length. */
    armLength: number;

    /** A mouth arm's radius, a share of the bell's wall. */
    armRadius: number;

    /** The mouth arms' roots above the margin, a share of the bell's height. */
    armHeight: number;

    /** Their roots from the middle, a share of the bell's radius. */
    armRoot: number;

    /** Their tips from the middle, a share of the bell's radius. */
    armSpread: number;

    /** The bell's opacity, from 0 to 1. */
    opacity: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = JELLYFISH_BUILD;

  /** The authored colors of the jellyfish whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = JELLYFISH_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<DrawKey, AutoMovieModelUnit>> =
    JELLYFISH_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    JELLYFISH_REFERENCE;

  /** Parameters for the pure declarative jellyfish part template. */
  export interface IPartParams {
    readonly bellDiameter?: PartMeasure;
    readonly bellHeight?: PartMeasure;
    readonly bellWall?: PartMeasure;
    readonly tentacleLength?: PartMeasure;
    readonly tentacles?: number;
    readonly tentacleLinks?: number;
    readonly arms?: number;
    readonly armLinks?: number;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    /** A rigid drawing cannot follow the bell. Leave it out for high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a jellyfish facing +Z. As `contraction` goes from 0 to 1, the `crown` rises
   * and the `margin` and tentacle roots (`tentacle1Root`, etc.) move inward with the bell.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareJellyfishPart(params);
  }
}
