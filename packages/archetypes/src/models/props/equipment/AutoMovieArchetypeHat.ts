import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { WornPropDrawDimension } from "../../../internal/wearable-geometry/WornPropDrawDimension";
import { createHatArchetype } from "../../../internal/wearable-geometry/createHatArchetype";

/** Constructs a brimmed hat, a baseball cap or a knitted beanie. */
export namespace AutoMovieArchetypeHat {
  /**
   * Build a hat with its crown toward `+Y`, the model's front toward `+Z`.
   *
   * `brimHat`, the default, is felt and stands on a circular brim.
   * `baseballCap` is a cloth dome with an arched visor standing forward.
   * `beanie` is a knitted dome on a turned-up cuff.
   *
   * @param params Source, style and measured dimensions for this item.
   * @param seed Stream for remaining catalogue measurements.
   * @returns A declaration with grip and wearing sites.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHat.Affordance,
    AutoMovieArchetypeHat.Dimension
  > {
    return createHatArchetype(params, seed);
  }

  /**
   * Places:
   *
   * - `hold`, `leftBrim`, `frontBrim`: finger pinches on the right, left and
   *   front of the brim, the visor or the cuff.
   * - `wear`: the crown's inside top, which rests on the head.
   * - `crownTop`: the top of the crown, where a hand is laid over it.
   * - `band`: the round opening the head enters.
   */
  export type Affordance =
    | "hold"
    | "wear"
    | "frontBrim"
    | "leftBrim"
    | "crownTop"
    | "band";

  /**
   * Brim diameter as width, crown diameter as depth and height in metres. Mass
   * is in kilograms. A cap adds its visor's length and a beanie its cuff's
   * height.
   */
  export type Dimension = WornPropDrawDimension;

  /** Source and identity shared by every style. */
  export interface IBase {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `wearable`. */
    id?: string;

    /** Crown diameter in metres. */
    depth: number;

    /** Crown height in metres. */
    height: number;

    /** Material thickness in metres. */
    thickness: number;

    /** Mass in kilograms. */
    mass: number;
  }

  /** A hat with a round brim, the default. */
  export interface IBrimHat extends IBase {
    /** The hat's cut. */
    style?: "brimHat";

    /** Brim diameter in metres. */
    width: number;
  }

  /** A cap with a visor. */
  export interface ICap extends IBase {
    /** The hat's cut. */
    style: "baseballCap";

    /** How far the visor stands before the crown, in metres. */
    visorLength: number;
  }

  /** A knitted beanie with a turned-up cuff. */
  export interface IBeanie extends IBase {
    /** The hat's cut. */
    style: "beanie";

    /** Cuff height in metres. */
    cuffHeight: number;
  }

  /** Spans in metres and mass in kilograms, with the style selecting them. */
  export type IParams = IBrimHat | ICap | IBeanie;
}
