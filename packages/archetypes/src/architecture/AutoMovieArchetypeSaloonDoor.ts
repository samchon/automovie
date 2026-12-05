import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSaloonDoorData } from "../internal/building-openings/AutoMovieArchetypeSaloonDoorData";

import { createSaloonDoorArchetype } from "../internal/building-openings/createSaloonDoorArchetype";

/** Constructs paired swinging saloon door leaves in a fixed passage. */
export namespace AutoMovieArchetypeSaloonDoor {
  /**
   * Build two independently hinged leaves across a selected opening.
   *
   * Each leaf allows 125 degrees forward and reverse. Its front push surface
   * travels with that leaf. The fixed `passage` spans from Y zero to the top of
   * the closed leaves.
   *
   * @param params Optional catalogue opening, scene ID and finite leaf height,
   *   thickness, floor gap or mass. The ID defaults to `saloonDoor`.
   * @param seed Numeric seed for omitted settings. Omission selects `30in` and
   *   the midpoint of each applicable leaf band.
   * @returns The two hinges and push surfaces with the fixed aperture.
   * @throws {AutoMovieArchetypeRefusal} If the opening choice or fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeSaloonDoor.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSaloonDoor.Affordance,
    AutoMovieArchetypeSaloonDoor.Dimension
  > {
    return createSaloonDoorArchetype(params, seed);
  }

  /**
   * The affordance ids. The doors hang in the plane `Z = 0` with their front
   * toward `+Z`:
   *
   * - `leftLeaf`, `rightLeaf`: each leaf's hinge at the opening's `+X` and `-X`
   *   jamb, halfway up the leaf on its front face, its `+Y` the vertical axis
   *   and its `+X` along the leaf toward the middle. Each swings on its own up
   *   to 125 degrees either way, so a person passes from the front or the
   *   back.
   * - `leftPush`, `rightPush`: the middle of each leaf's front face, where a hand
   *   or shoulder pushes it open, a surface whose `+Y` points out along `+Z` at
   *   rest, half the `opening` across and the leaf's `height` tall. Each rides
   *   its leaf's hinge.
   * - `passage`: the doorway itself, an unrotated aperture at the floor's middle,
   *   the catalogue `opening` wide and tall from the floor to the closed
   *   leaves' top (`gap` plus `height`).
   */
  export type Affordance =
    | "leftLeaf"
    | "rightLeaf"
    | "leftPush"
    | "rightPush"
    | "passage";

  /**
   * Catalogue opening width, leaf height, thickness and floor gap in metres,
   * and paired mass in kilograms.
   */
  export type Dimension = "opening" | "height" | "thickness" | "gap" | "mass";

  /**
   * Metres for the selected opening and leaf dimensions, and kilograms for
   * mass.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    opening: "m",
    height: "m",
    thickness: "m",
    gap: "m",
    mass: "kg",
  };

  /** Catalogue clear-width labels `30in`, `32in` and `36in`. */
  export type Opening = "30in" | "32in" | "36in";

  /**
   * Clear width in metres for each opening label. The first row supplies the
   * seedless selection.
   */
  export const OPENINGS: Readonly<
    Record<Opening, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "30in": { opening: 30 * AutoMovieArchetypeUnits.INCH },
    "32in": { opening: 32 * AutoMovieArchetypeUnits.INCH },
    "36in": { opening: 36 * AutoMovieArchetypeUnits.INCH },
  };

  /** Optional opening size, scene ID and applicable finite leaf measurements. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "opening">, number>
  > {
    /** Selects the catalogue clear width. Omit it and the seed for `30in`. */
    size?: Opening;

    /** Scene object ID, defaulting to `saloonDoor`. */
    id?: string;
  }

  /**
   * Admitted height, thickness, lower gap and mass ranges for the paired
   * leaves.
   */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "opening">, IAutoMovieArchetypeBand>
  > = {
    height: AutoMovieArchetypeBand.metres(
      40 * AutoMovieArchetypeUnits.INCH,
      40 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSaloonDoorData.DOORS,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      0.75 * AutoMovieArchetypeUnits.INCH,
      0.75 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSaloonDoorData.DOORS,
    ),
    gap: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeSaloonDoorData.GAP,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      8,
      16,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
