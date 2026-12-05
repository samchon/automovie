import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeStillRingsData } from "../internal/suspended-apparatus/AutoMovieArchetypeStillRingsData";

import { createStillRingsArchetype } from "../internal/suspended-apparatus/createStillRingsArchetype";

/** Constructs the still rings archetype from its recipe. */
export namespace AutoMovieArchetypeStillRings {
  /**
   * A competition still-rings frame. Each ring has its own grip and fore-aft
   * travel around its cable attachment. The model stands on the floor and the
   * two rings sit side by side along X.
   *
   * @param params Fixed dimensions within the admitted bands and its model id.
   * @param seed Draws unspecified dimensions within their bands; absent selects
   *   their midpoints.
   * @returns The framed apparatus with two independently posed suspensions.
   * @throws {AutoMovieArchetypeRefusal} When a fixed dimension lies outside its
   *   band.
   */
  export function create(
    params: AutoMovieArchetypeStillRings.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStillRings.Affordance,
    AutoMovieArchetypeStillRings.Dimension
  > {
    return createStillRingsArchetype(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `leftPivot`, `rightPivot`: each ring's cable attachment under the beam, on
   *   `+X` and `-X` half the `spacing` from the middle, the lower inner edge's
   *   height plus the `suspension` above the floor. Each is a hinge whose `+Y`
   *   axis runs along `X`, so the cable, strap and ring swing fore and aft, up
   *   to 80 degrees either way.
   * - `leftGrip`, `rightGrip`: the bottom of each ring, the tube's axis at the
   *   ring's lowest point, where a hand closes round the tube's diameter
   *   (`diameter`); any turn about it is the same grasp. Each frame is
   *   unrotated at rest, with `+X` along the ring's bottom, and rides its
   *   side's pivot, so it moves as the ring swings. The grip is one of the
   *   ring's 12 straight sections long.
   */
  export type Affordance =
    | "leftGrip"
    | "rightGrip"
    | "leftPivot"
    | "rightPivot";

  /**
   * Ring bore, wall thickness, lower inner edge above the floor, attachment
   * span and spacing, strap dimensions, and model mass.
   */
  export type Dimension =
    | "opening"
    | "diameter"
    | "innerHeight"
    | "suspension"
    | "spacing"
    | "strapLength"
    | "strapWidth"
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
    opening: "m",
    diameter: "m",
    innerHeight: "m",
    suspension: "m",
    spacing: "m",
    strapLength: "m",
    strapWidth: "m",
    mass: "kg",
  };

  /** Official dimensional bands and a provisional mass for the coarse frame. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    opening: AutoMovieArchetypeBand.metres(
      0.179,
      0.181,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.027,
      0.029,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    innerHeight: AutoMovieArchetypeBand.metres(
      2.895,
      2.905,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    // Retain the official pivot-height tolerance for every permitted inner height.
    suspension: AutoMovieArchetypeBand.metres(
      2.995,
      3.005,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    spacing: AutoMovieArchetypeBand.metres(
      0.495,
      0.505,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    strapLength: AutoMovieArchetypeBand.metres(
      0.69,
      0.71,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    strapWidth: AutoMovieArchetypeBand.metres(
      0.03,
      0.05,
      AutoMovieArchetypeStillRingsData.NORMS,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      135,
      159,
      "Provisional model mass. SPIETH lists a 160 kg shipping weight (https://www.spieth-gymnastics.com/ring-frame-berlin/1384034).",
      true,
    ),
  };
}
