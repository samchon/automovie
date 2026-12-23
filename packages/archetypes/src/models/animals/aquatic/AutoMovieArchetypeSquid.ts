import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SQUID_REFERENCE } from "../../../internal/squid-geometry/SQUID_REFERENCE";
import { SQUID_UNITS } from "../../../internal/squid-geometry/SQUID_UNITS";
import { createSquidArchetype } from "../../../internal/squid-geometry/createSquidArchetype";

/** Declares a squid swimming tail first. */
export namespace AutoMovieArchetypeSquid {
  /**
   * Declare a squid stretched out in the water: a pointed mantle with two
   * fins, a head with its eyes and funnel, eight arms and two longer
   * tentacles.
   *
   * The origin is the centre of the mantle's opening. The mantle's tip leads
   * toward `+Z` and the arms trail along `-Z`, the way a backward jet carries
   * it; `-Y` is the funnel's side. The mantle keeps its resting width while
   * the motion pulses.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSquid.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSquid.Affordance,
    AutoMovieArchetypeSquid.Dimension
  > {
    return createSquidArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `arm1` to `arm8`: an arm's ball joint at the head, in whole steps about
   *   `Z`.
   * - `leftTentacle` and `rightTentacle`: a tentacle's ball joint at the
   *   head; `+X` is left.
   *
   * All ten swing and twist without a limit: a squid's limb has no bone and no
   * joint that would stop it.
   */
  export type Affordance = `arm${number}` | "leftTentacle" | "rightTentacle";

  /**
   * The measurements, metres except where stated:
   *
   * - `mantleLength`: from the mantle's opening to its tip.
   * - `mantleDiameter`: the mantle at its thickest.
   * - `finSpan`: both fins from edge to edge.
   * - `armLength`: each of the eight arms.
   * - `tentacleLength`: each of the two tentacles.
   * - `mass`: the animal without the water in its mantle, kilograms.
   */
  export type Dimension =
    | "mantleLength"
    | "mantleDiameter"
    | "finSpan"
    | "armLength"
    | "tentacleLength"
    | "mass";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `squid`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SQUID_UNITS;

  /** One authored layout to pass to {@link create}; it was not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SQUID_REFERENCE;
}
