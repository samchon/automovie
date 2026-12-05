import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { DOUBLE_SCULL_HULL_SOURCE } from "../internal/watercraft-geometry/DOUBLE_SCULL_HULL_SOURCE";
import { DOUBLE_SCULL_WEIGHT_SOURCE } from "../internal/watercraft-geometry/DOUBLE_SCULL_WEIGHT_SOURCE";
import { DOUBLE_SCULL_OARS_SOURCE } from "../internal/watercraft-geometry/DOUBLE_SCULL_OARS_SOURCE";
import { DOUBLE_SCULL_RIG_SOURCE } from "../internal/watercraft-geometry/DOUBLE_SCULL_RIG_SOURCE";

import { createDoubleScullArchetype } from "../internal/watercraft-geometry/createDoubleScullArchetype";

/** Constructs the double scull archetype from its recipe. */
export namespace AutoMovieArchetypeDoubleScull {
  /**
   * Build a two-station racing shell with four articulated sculls.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`. The
   * rowers face aft. Each seat slides towards the bow from its catch position.
   * Separate sweep and dip joints carry the corresponding oar's handle and
   * blade tip. The locks stand at a sculling shell's height of work above the
   * seat, the left 15 mm above the right, so the left handle crosses over the
   * right.
   *
   * Hull and oar dimensions use catalogue figures. The cockpit, rail, blade
   * thickness and intervening hull sections are staging estimates.
   *
   * @param params Optional scene ID and fixed values in metres or kilograms.
   * @param seed Optional seed for the factory. The dimension bands are fixed.
   * @returns The hull, two sliding seats, four footplates, and four sculls.
   * @throws {AutoMovieArchetypeRefusal} For a value other than the fixed
   *   figure.
   */
  export function create(
    params: AutoMovieArchetypeDoubleScull.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDoubleScull.Affordance,
    AutoMovieArchetypeDoubleScull.Dimension
  > {
    return createDoubleScullArchetype(params, seed);
  }

  /* Fixed reference hull measurements and station contact ids. */
  /** Station prefix. `bow` is forward and `stroke` is aft. */
  export type Station = "bow" | "stroke";
  /** Side suffix from the aft-facing rower's point of view. */
  export type Side = "Left" | "Right";
  /**
   * The affordance ids, each prefixed by its `Station` (`bow` or `stroke`) and,
   * for the oars and feet, its `Side` (`Left` or `Right` from the aft-facing
   * rower's point of view). The bow points along `+Z`:
   *
   * - `bowSlide`, `strokeSlide`: each seat's slide on its rails, a slider whose
   *   travel moves the seat up to 0.48 m along `+Z`, toward the bow, from its
   *   catch position.
   * - `bowSeat`, `strokeSeat`: each sliding seat, facing aft, riding its slide.
   * - `bowLeftFoot` and the like: each footplate's surface, tilted back toward
   *   the rower, where one foot pushes.
   * - `bowLeftSweep` and the like: each oar's sweep about its lock's upright, a
   *   wheel turning up to 60 degrees to either side.
   * - `bowLeftDip` and the like: each oar's dip about a level axis at the lock,
   *   up to 15 degrees one way and 20 the other, riding its sweep; it carries
   *   the oar's grip, shaft and blade.
   * - `bowLeftHandle` and the like: each oar's handle, a handle one hand holds in
   *   a power grip round its 34 mm, riding its dip; any turn about it is the
   *   same grasp.
   * - `bowLeftBladeTip` and the like: each blade's outer end, a surface 0.22 m
   *   deep whose `+Y` points out along the oar, riding its dip.
   */
  export type Affordance =
    | `${Station}${"Seat" | "Slide"}`
    | `${Station}${Side}${"Foot" | "Handle" | "Sweep" | "Dip" | "BladeTip"}`;
  /** Overall length, beam, and oar length in metres, complete mass in kilograms. */
  export type Dimension = "length" | "beam" | "oarLength" | "mass";
  /** Optional scene ID and values equal to the figures in {@link BANDS}. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject ID. Defaults to `doubleScull`. */
    id?: string;
  }
  /** Units of the fixed reference dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    beam: "m",
    oarLength: "m",
    mass: "kg",
  };
  /** Fixed hull and oar dimensions and the mass including four sculls. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      9.4,
      9.4,
      DOUBLE_SCULL_HULL_SOURCE,
    ),
    beam: AutoMovieArchetypeBand.metres(
      0.33,
      0.33,
      DOUBLE_SCULL_HULL_SOURCE,
    ),
    oarLength: AutoMovieArchetypeBand.metres(
      2.9,
      2.9,
      `${DOUBLE_SCULL_OARS_SOURCE}; rigged to ${DOUBLE_SCULL_RIG_SOURCE}`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      32.64,
      32.64,
      `${DOUBLE_SCULL_WEIGHT_SOURCE}; plus four 1.41 kg sculls (${DOUBLE_SCULL_OARS_SOURCE})`,
    ),
  };
}
