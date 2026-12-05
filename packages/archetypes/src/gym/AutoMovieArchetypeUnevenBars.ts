import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeUnevenBarsData } from "../internal/suspended-apparatus/AutoMovieArchetypeUnevenBarsData";

import { createUnevenBarsArchetype } from "../internal/suspended-apparatus/createUnevenBarsArchetype";

/** Constructs the uneven bars archetype from its recipe. */
export namespace AutoMovieArchetypeUnevenBars {
  /**
   * Competition uneven bars at the chosen inner diagonal distance. The bars run
   * along X, with the higher bar toward +Z and the origin on the floor between
   * them. `lowBar` and `highBar` mark the centres of their respective grip
   * axes.
   *
   * @param params Fixed dimensions inside the admitted bands and its model id.
   * @param seed Draws unspecified dimensions inside their bands; absent selects
   *   midpoints.
   * @returns The uneven bars with both round grip surfaces.
   * @throws {AutoMovieArchetypeRefusal} When a fixed dimension lies outside its
   *   band.
   */
  export function create(
    params: AutoMovieArchetypeUnevenBars.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeUnevenBars.Affordance,
    AutoMovieArchetypeUnevenBars.Dimension
  > {
    return createUnevenBarsArchetype(params, seed);
  }

  /* The competition uneven bars dimensions and named grips. */
  /**
   * The affordance ids:
   *
   * - `lowBar`: the low rail, on `-Z`, its top at `lowHeight`.
   * - `highBar`: the high rail, on `+Z`, its top at `highHeight`.
   *
   * Each is a bar the hands grip anywhere along its whole `length`, the rail's
   * diameter (`diameter`) across the grip, and any turn about it is the same
   * grasp. Each frame is unrotated at the rail's middle on its axis, so `+X`
   * runs along the rail and `+Y` up.
   */
  export type Affordance = "lowBar" | "highBar";

  /**
   * Rail dimensions, upper edge heights, the inner diagonal separation, and
   * model mass.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "lowHeight"
    | "highHeight"
    | "diagonal"
    | "mass";

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    diameter: "m",
    lowHeight: "m",
    highHeight: "m",
    diagonal: "m",
    mass: "kg",
  };

  /** The standard-height competition setup and a provisional model mass. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      2.39,
      2.41,
      AutoMovieArchetypeUnevenBarsData.NORMS,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.0392,
      0.0404,
      AutoMovieArchetypeUnevenBarsData.NORMS,
    ),
    lowHeight: AutoMovieArchetypeBand.metres(
      1.74,
      1.76,
      AutoMovieArchetypeUnevenBarsData.NORMS,
    ),
    highHeight: AutoMovieArchetypeBand.metres(
      2.54,
      2.56,
      AutoMovieArchetypeUnevenBarsData.NORMS,
    ),
    diagonal: AutoMovieArchetypeBand.metres(
      1.3,
      1.81,
      AutoMovieArchetypeUnevenBarsData.NORMS,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      100,
      120,
      "Provisional model mass. SPIETH Munich lists a 121 kg shipping weight (https://www.spieth-gymnastics.com/uneven-bars-munich/1383220).",
      true,
    ),
  };
}
