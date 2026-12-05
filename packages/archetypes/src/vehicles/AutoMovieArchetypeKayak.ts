import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeKayakData } from "../internal/watercraft-geometry/AutoMovieArchetypeKayakData";

import { createKayakArchetype } from "../internal/watercraft-geometry/createKayakArchetype";

/** The canonical producer and authoring contract for a kayak. */
export namespace AutoMovieArchetypeKayak {
  /**
   * Build a sit-inside kayak with an open cockpit and fixed footbraces.
   *
   * The bow points along local `+Z` and the reference waterline is `Y = 0`. The
   * `seat` faces the bow. `leftFoot` is on `+X` and `rightFoot` on `-X`, both
   * tilted inside the cockpit. The dimensions follow the Pungo 120. Wall
   * thickness, seat installation, and brace geometry are staging estimates.
   *
   * @param params Optional scene ID and explicit reference figures, in metres
   *   or kilograms as listed in {@link UNITS}.
   * @param seed Optional seed for the factory. The dimension bands are fixed.
   * @returns The enclosed-deck hull, open cockpit, seat, and footbrace faces.
   * @throws {AutoMovieArchetypeRefusal} For a value other than the fixed
   *   figure.
   */
  export function create(
    params: AutoMovieArchetypeKayak.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeKayak.Affordance,
    AutoMovieArchetypeKayak.Dimension
  > {
    return createKayakArchetype(params, seed);
  }

  /* Fixed dimension sites and the three contact affordance names. */
  /**
   * The affordance ids. The bow points along `+Z`:
   *
   * - `seat`: the cockpit's seat, an unrotated seat frame at its front edge
   *   facing the bow, where the paddler sits.
   * - `leftFoot`, `rightFoot`: the footbrace faces on `+X` and `-X`, 0.53 m ahead
   *   of the middle, each tilted back 70 degrees toward the paddler so its `+Y`
   *   points at the sole, 0.21 m along the toes by 0.105 m across; the
   *   paddler's feet push on them (see `Brace`).
   */
  export type Affordance = "seat" | Brace;

  /** Foot contact faces. `leftFoot` is on local `+X` and `rightFoot` on `-X`. */
  export type Brace = "leftFoot" | "rightFoot";
  /** Overall and cockpit dimensions in metres and bare hull mass in kilograms. */
  export type Dimension =
    | "length"
    | "beam"
    | "depth"
    | "cockpitLength"
    | "cockpitWidth"
    | "mass";
  /** Optional scene ID and values equal to the fixed figures in {@link BANDS}. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject ID. Defaults to `kayak`. */
    id?: string;
  }
  /** Units of the fixed hull, cockpit and mass figures. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    beam: "m",
    depth: "m",
    cockpitLength: "m",
    cockpitWidth: "m",
    mass: "kg",
  };
  /** Fixed Pungo 120 envelope, cockpit opening and bare hull mass. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      3.66,
      3.66,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
    beam: AutoMovieArchetypeBand.metres(
      0.74,
      0.74,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.33,
      0.33,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
    cockpitLength: AutoMovieArchetypeBand.metres(
      1.45,
      1.45,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
    cockpitWidth: AutoMovieArchetypeBand.metres(
      0.56,
      0.56,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      22,
      22,
      AutoMovieArchetypeKayakData.SOURCE,
    ),
  };
}
