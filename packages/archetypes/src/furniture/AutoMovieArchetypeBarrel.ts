import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { BARREL_DRUM } from "../internal/storage-mechanisms/BARREL_DRUM";
import { BARREL_KEG } from "../internal/storage-mechanisms/BARREL_KEG";
import { BARREL_KEG_MASS } from "../internal/storage-mechanisms/BARREL_KEG_MASS";

import { createBarrelArchetype } from "../internal/furniture-geometry/createBarrelArchetype";

/** Constructs an upright empty steel drum or beer keg with two rim grips. */
export namespace AutoMovieArchetypeBarrel {
  /**
   * Build an upright empty barrel with its axis along model `+Y`.
   *
   * The steel drum is 22.5 inches across and its chosen drawing supplies height
   * and mass together. The keg uses bands for all three dimensions.
   *
   * @param params Kind, optional drum model, scene ID and applicable fixed
   *   values. The ID defaults to `barrel`.
   * @param seed Numeric seed for omitted values. Without it the drum defaults
   *   to `DWG20459` and the keg uses its band midpoints.
   * @returns The barrel with opposed top rim grips and an upward stacking
   *   surface.
   * @throws {AutoMovieArchetypeRefusal} If a variant, model or fixed dimension
   *   is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeBarrel.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBarrel.Affordance,
    AutoMovieArchetypeBarrel.Dimension
  > {
    return createBarrelArchetype(params, seed);
  }

  /**
   * The kinds of barrel:
   *
   * - `steelDrum`: a 55 gallon steel drum.
   * - `keg`: a 50 litre keg.
   */
  export type Kind = "steelDrum" | "keg";

  /** Barrel kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = ["steelDrum", "keg"];

  /**
   * `left` and `right` lie on the top rim at `+X` and `-X` with outward grip
   * normals. `top` is the upward stacking surface.
   */
  export type Affordance = "left" | "right" | "top";

  /** Outside diameter and height in metres, and empty mass in kilograms. */
  export type Dimension = "diameter" | "height" | "mass";

  /** Metres for diameter and height, kilograms for empty mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    diameter: "m",
    height: "m",
    mass: "kg",
  };

  /** Pipeline Packaging drawing IDs for the tight-head and open-head drums. */
  export type Drum = "DWG20459" | "DWG20443";

  /**
   * Paired heights and masses from DWG20459 and DWG20443. The first entry is
   * the seedless default.
   */
  export const DRUMS: Readonly<
    Partial<
      Record<
        Kind,
        Readonly<Record<Drum, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = {
    steelDrum: {
      DWG20459: {
        height: 34.75 * AutoMovieArchetypeUnits.INCH,
        mass: 38.4 * AutoMovieArchetypeUnits.POUND,
      },
      DWG20443: {
        height: 35.25 * AutoMovieArchetypeUnits.INCH,
        mass: 43 * AutoMovieArchetypeUnits.POUND,
      },
    },
  };

  /**
   * Barrel kind, optional scene ID, steel drum model and applicable finite
   * dimensions.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Selects steel drum or keg construction and dimension admission. */
    kind: Kind;

    /** Optional steel drum model. The keg takes its dimensions from its bands. */
    model?: Drum;

    /** Scene object ID, defaulting to `barrel`. */
    id?: string;
  }

  /**
   * The steel drum's fixed diameter and the keg's diameter, height and mass
   * ranges.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    steelDrum: {
      diameter: AutoMovieArchetypeBand.metres(
        22.5 * AutoMovieArchetypeUnits.INCH,
        22.5 * AutoMovieArchetypeUnits.INCH,
        BARREL_DRUM,
      ),
    },
    keg: {
      diameter: AutoMovieArchetypeBand.metres(
        0.379,
        0.383,
        BARREL_KEG,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.597,
        0.603,
        BARREL_KEG,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        11.2,
        12.1,
        BARREL_KEG_MASS,
        true,
      ),
    },
  };
}
