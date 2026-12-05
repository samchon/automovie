import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeLoadData } from "../internal/load-models/AutoMovieArchetypeLoadData";

import { createLoadArchetype } from "../internal/furniture-geometry/createLoadArchetype";

/**
 * Constructs a crate or sack proxy with paired end grips and a stacking
 * surface.
 */
export namespace AutoMovieArchetypeLoad {
  /**
   * Build a floor-standing rectangular load with its length along X.
   *
   * Crate grip frames lie 0.03 metres below the top at each short end. Sack
   * grip frames use half height. `top` describes the solid upper face.
   *
   * @param params Kind, optional scene ID, finite dimensions and optional crate
   *   contents in kilograms. The ID defaults to `load`.
   * @param seed Numeric seed for omitted dimensions. Omit it for band
   *   midpoints.
   * @returns The load's geometry, local contacts and total modeled mass.
   * @throws {AutoMovieArchetypeRefusal} If a kind, fixed dimension or contents
   *   mass is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeLoad.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLoad.Affordance,
    AutoMovieArchetypeLoad.Dimension
  > {
    return createLoadArchetype(params, seed);
  }

  /**
   * The kinds of load, each with its own geometry, grip height and mass rule:
   *
   * - `crate`: a rigid crate.
   * - `sack`: a filled sack.
   */
  export type Kind = "crate" | "sack";

  /** Load kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = ["crate", "sack"];

  /**
   * Maximum total mass of the modeled load, in kilograms.
   *
   * @see https://www.hse.gov.uk/pubns/indg143.pdf
   */
  export const LIMIT: number = 25;

  /**
   * Maximum crate contents in kilograms. Adding 22.5 kilograms to the heaviest
   * 2.5 kilogram crate gives the modeled total limit.
   */
  export const CONTENTS: number = 22.5;

  /**
   * `left` and `right` are the `+X` and `-X` end grips. `top` covers the
   * rectangular upper face.
   */
  export type Affordance = "left" | "right" | "top";

  /**
   * Length along X, height along Y and depth along Z in metres. `mass` is the
   * base crate or whole sack mass in kilograms.
   */
  export type Dimension = "length" | "height" | "depth" | "mass";

  /** Metres for model extents and kilograms for base load mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    height: "m",
    depth: "m",
    mass: "kg",
  };

  /** Load kind, optional scene ID, fixed band dimensions and contents mass. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Chooses crate or sack dimensions and extra contents admission. */
    kind: Kind;

    /** Scene object ID, defaulting to `load`. */
    id?: string;

    /**
     * Finite extra mass between 0 and 22.5 kilograms for a crate. A sack admits
     * only zero. Defaults to zero.
     */
    load?: number;
  }

  /**
   * Shape and base mass intervals per load kind. Extra contents contribute to
   * body mass separately.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    crate: {
      length: AutoMovieArchetypeBand.metres(
        0.6,
        0.6,
        AutoMovieArchetypeLoadData.EURO,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.4,
        0.4,
        AutoMovieArchetypeLoadData.EURO,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.1475,
        0.28,
        AutoMovieArchetypeLoadData.EURO,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.5,
        2.5,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    sack: {
      length: AutoMovieArchetypeBand.metres(
        0.41,
        0.413,
        AutoMovieArchetypeLoadData.SACK,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.41,
        0.413,
        AutoMovieArchetypeLoadData.SACK,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.15,
        0.15,
        AutoMovieArchetypeLoadData.SACK,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        25,
        25,
        AutoMovieArchetypeLoadData.SACK,
        true,
      ),
    },
  };
}
