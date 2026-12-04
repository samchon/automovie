import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSafeData } from "../internal/storage-mechanisms/AutoMovieArchetypeSafeData";

import { createSafeArchetype } from "../internal/storage-mechanisms/createSafeArchetype";

/** Constructs a closed steel safe with a fixed front-door hinge frame. */
export namespace AutoMovieArchetypeSafe {
  /**
   * Build a closed steel safe with its back at model Z zero.
   *
   * The body is centred in X and rests on the floor. The front door fills the
   * opening between the two stiles and two horizontal rails.
   *
   * @param params Optional hinge side, scene object ID and dimensions equal to
   *   their recorded band values.
   * @param seed Numeric seed for omitted dimensions. This model's bands have
   *   equal endpoints.
   * @returns The closed safe and its resting `door` hinge frame.
   * @throws {AutoMovieArchetypeRefusal} If hinge side or a fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeSafe.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSafe.Affordance,
    AutoMovieArchetypeSafe.Dimension
  > {
    return createSafeArchetype(params, seed);
  }

  /**
   * `door` names the resting hinge frame on the selected side. The frame has no
   * authored travel.
   */
  export type Affordance = "door";

  /**
   * Outside height, width and depth, door opening height and width and slab
   * thickness in metres. `mass` is in kilograms.
   */
  export type Dimension =
    | "height"
    | "width"
    | "depth"
    | "clearHeight"
    | "clearWidth"
    | "door"
    | "mass";

  /** Metres for body and door geometry, kilograms for body mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    width: "m",
    depth: "m",
    clearHeight: "m",
    clearWidth: "m",
    door: "m",
    mass: "kg",
  };

  /** Optional scene object ID, hinge side and values equal to the model's bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** `left` places the hinge on `-X` and `right` on `+X`. Defaults to `right`. */
    hinge?: "left" | "right";

    /** Scene object ID, defaulting to `safe`. */
    id?: string;
  }

  /**
   * Fixed outside dimensions, door opening, slab thickness and mass from the
   * BFX6030 catalogue record.
   */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    height: AutoMovieArchetypeBand.metres(
      59.25 * AutoMovieArchetypeUnits.INCH,
      59.25 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    width: AutoMovieArchetypeBand.metres(
      30 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    depth: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    clearHeight: AutoMovieArchetypeBand.metres(
      51.75 * AutoMovieArchetypeUnits.INCH,
      51.75 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    clearWidth: AutoMovieArchetypeBand.metres(
      (22 + 5 / 16) * AutoMovieArchetypeUnits.INCH,
      (22 + 5 / 16) * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    door: AutoMovieArchetypeBand.metres(
      4.75 * AutoMovieArchetypeUnits.INCH,
      4.75 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1081 * AutoMovieArchetypeUnits.POUND,
      1081 * AutoMovieArchetypeUnits.POUND,
      AutoMovieArchetypeSafeData.AMSEC,
    ),
  };
}
