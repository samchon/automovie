import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { DECK_BANDS } from "../../../internal/vehicle-structures/DECK_BANDS";
import { DECK_UNITS } from "../../../internal/vehicle-structures/DECK_UNITS";
import { createDeckArchetype } from "../../../internal/vehicle-structures/createDeckArchetype";

/** Constructs the deck archetype from its recipe. */
export namespace AutoMovieArchetypeDeck {
  /**
   * A stretch of a ship's flush weather deck between its two sides, with ISO
   * 5480 guardrails along each side.
   *
   * @param params Source location, deck length, beam, plate thickness and any
   *   fixed guardrail dimension.
   * @param seed Draws within each free dimension's band.
   * @returns The deck model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDeck.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDeck.Affordance,
    AutoMovieArchetypeDeck.Dimension
  > {
    return createDeckArchetype(params, seed);
  }

  /**
   * The affordance ids: `deck`, the walking surface between the stanchions;
   * `leftRail`, `rightRail`, the toprails along the `+X` and `-X` sides.
   */
  export type Affordance = "deck" | "leftRail" | "rightRail";

  /** Drawn ISO 5480 guardrail dimensions, metres. */
  export type DrawnDimension =
    | "height"
    | "toprail"
    | "wall"
    | "rail"
    | "lowest"
    | "opening"
    | "spacing"
    | "breadth"
    | "thickness";

  /**
   * All deck dimensions: site `length`, `beam` and `plate` thickness, derived
   * `minBeam`, drawn guardrail dimensions and steel `mass`.
   */
  export type Dimension =
    | DrawnDimension
    | "length"
    | "beam"
    | "plate"
    | "minBeam"
    | "mass";

  /** Each dimension's unit, which its band or limit shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DECK_UNITS;

  /** Source location, deck length, beam, plate thickness and optional overrides. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "minBeam" | "mass">, number>
  > {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

    /** Stretch length fore and aft, metres. */
    length: number;

    /** Deck breadth between ship sides, metres. */
    beam: number;

    /** Deck plate thickness under the walking surface, metres. */
    plate: number;

    /** The model's id, unique in a scene; `deck` when absent. */
    id?: string;
  }

  /**
   * A Liberty ship's whole deck (ASME EC2-S-C1, 441 ft 6 in by 57 ft) paired
   * with a 20 mm authored plate thickness.
   */
  export const REFERENCE: Readonly<Pick<IParams, "length" | "beam" | "plate">> = {
    length:
      441 * AutoMovieArchetypeUnits.FOOT + 6 * AutoMovieArchetypeUnits.INCH,
    beam: 57 * AutoMovieArchetypeUnits.FOOT,
    plate: 0.02,
  };

  /** ISO 5480 guardrail bands. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand>> =
    DECK_BANDS;
}
