import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { POUR_VESSEL_BUILDS } from "../../../internal/container-geometry/POUR_VESSEL_BUILDS";
import { createPourVesselArchetype } from "../../../internal/container-geometry/createPourVesselArchetype";

/** A ceramic serving cup or pouring pitcher. */
export namespace AutoMovieArchetypePourVessel {
  /**
   * Build a rigid, empty ceramic serving cup or pouring pitcher. Both stand at
   * the base centre with +Y up and a loop handle on the -Z side. The upward
   * `mouth` socket lies at the centre of the open rim. The cup's `lip` is on the
   * +Z inner rim, and the pitcher's is on its +Z projecting spout.
   *
   * The pitcher has a tapered open body with a spout opposite its handle, a
   * layout documented on Chesapeake Pottery's tankard pitcher at The Met
   * (https://www.metmuseum.org/art/collection/search/768777). The motion author
   * supplies liquid separately.
   *
   * @param params Vessel kind, scene id and any fixed dimensions.
   * @param seed Draws the remaining dimensions. Without a seed a free dimension
   *   is refused.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypePourVessel.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePourVessel.Affordance,
    AutoMovieArchetypePourVessel.Dimension
  > {
    return createPourVesselArchetype(params, seed);
  }

  /**
   * The serving vessel variants admitted by the factory and listed in the
   * catalogue.
   */
  export const KINDS: readonly Kind[] = ["cup", "pitcher"];

  /** The receiving cup or the pouring pitcher. */
  export type Kind = "cup" | "pitcher";

  /** The open `mouth`, the pouring `lip` and the loop `handle` a hand hooks. */
  export type Affordance = "mouth" | "lip" | "handle";

  /** Rim height and diameter in metres, and empty mass in kilograms. */
  export type Dimension = "height" | "diameter" | "mass";

  /** How a vessel is made, metres unless stated. */
  export interface IBuild {
    /** Thickness of the wall. */
    wall: number;

    /** Thickness of the floor. */
    floor: number;

    /** The base's diameter as a share of the rim's. */
    base: number;

    /** Radius of the handle's bar. */
    bar: number;

    /** Clear height of the loop, level with the middle of the vessel. */
    loop: number;

    /** Clear depth of the loop behind the rim. */
    opening: number;

    /** The spout at `+Z`; a cup has none. */
    spout: ISpout;
  }

  /** How the rim is drawn out into a spout. */
  export interface ISpout {
    /** How far the tip stands out, as a share of the rim's radius. */
    reach: number;

    /** How far the rim beside the tip stands out, as a share of the reach. */
    shoulder: number;
  }

  /** The build of each kind. */
  export type IBuilds = Record<Kind, IBuild>;

  /** The builds of vessels whose author states none; all of it is authored. */
  export const BUILDS: Readonly<IBuilds> = POUR_VESSEL_BUILDS;

  /** Select a serving vessel and optionally fix its size, mass and build. */
  export interface IParams {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which silhouette to construct. */
    kind: Kind;

    /** Unique scene id; the vessel's name when absent. */
    id?: string;

    /**
     * Whose sizes these are. `published` takes the makers' bands. A `specimen`
     * states its own height, diameter and mass.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** What the vessel is made to, over {@link BUILDS}. */
    build?: Partial<IBuild>;

    /** Vertical distance in metres from the base to the rim. */
    height?: number;

    /** Outside rim diameter in metres across X, excluding the spout. */
    diameter?: number;

    /** Empty vessel mass in kilograms. */
    mass?: number;
  }
}
