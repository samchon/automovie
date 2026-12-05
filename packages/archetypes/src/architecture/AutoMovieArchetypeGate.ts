import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeGateData } from "../internal/building-openings/AutoMovieArchetypeGateData";

import { createGateArchetype } from "../internal/building-openings/createGateArchetype";

/** Constructs a static turnstile or speed-gate proxy with an alignment aperture. */
export namespace AutoMovieArchetypeGate {
  /**
   * Build a turnstile with one cabinet and an arm, or a speed gate with opposed
   * cabinets and two wings.
   *
   * The floor-level `passage` records the nominal lane span. The `top` surface
   * occupies the `-X` cabinet at its measured height.
   *
   * @param params Required gate kind, optional lane selection and scene ID, and
   *   applicable dimensions. The default ID is `gate`.
   * @param seed Numeric seed for omitted settings. Omission uses lane `457` for
   *   a turnstile or `615` for a speed gate and the band midpoints.
   * @returns The static barrier, nominal aperture and cabinet top surface.
   * @throws {AutoMovieArchetypeRefusal} If a kind, lane or fixed value is
   *   inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeGate.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGate.Affordance,
    AutoMovieArchetypeGate.Dimension
  > {
    return createGateArchetype(params, seed);
  }

  /** Selects a one-cabinet `turnstile` or two-cabinet `speedGate`. */
  export type Kind = "turnstile" | "speedGate";

  /** The admitted gate kinds in turnstile then speed-gate order. */
  export const KINDS: readonly Kind[] = ["turnstile", "speedGate"];

  /**
   * Width labels in millimetres. Turnstiles use `457`, `508` or `559` and speed
   * gates use `615` or `915`.
   */
  export type Passage = "457" | "508" | "559" | "615" | "915";

  /** Catalogue nominal lane spans recorded in metres by kind and width label. */
  export const PASSAGES: Readonly<
    Record<
      Kind,
      Readonly<
        Partial<Record<Passage, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = {
    turnstile: {
      "457": { passage: 0.457 },
      "508": { passage: 0.508 },
      "559": { passage: 0.559 },
    },
    speedGate: { "615": { passage: 0.615 }, "915": { passage: 0.915 } },
  };

  /** Floor-level nominal `passage` aperture and `top` of the cabinet at `-X`. */
  export type Affordance = "passage" | "top";

  /**
   * Lane span, cabinet width, height and length, barrier height and turnstile
   * arm reach and diameter in metres. Mass is in kilograms.
   */
  export type Dimension =
    | "passage"
    | "width"
    | "height"
    | "length"
    | "barrier"
    | "reach"
    | "arm"
    | "mass";

  /** Metres for physical gate dimensions and kilograms for mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    passage: "m",
    width: "m",
    height: "m",
    length: "m",
    barrier: "m",
    reach: "m",
    arm: "m",
    mass: "kg",
  };

  /**
   * Required gate kind, optional lane and scene ID, and dimensions applicable
   * to that kind.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "passage">, number>
  > {
    /** Selects the cabinet and barrier arrangement and its measurement bands. */
    kind: Kind;

    /** Selects a nominal lane width from the chosen kind's catalogue. */
    lane?: Passage;

    /** Scene object ID, defaulting to `gate`. */
    id?: string;
  }

  /**
   * Free dimensions by gate kind. The lane width comes from the catalogue
   * selection.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    turnstile: {
      width: AutoMovieArchetypeBand.metres(
        0.178,
        0.178,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.965,
        0.965,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      length: AutoMovieArchetypeBand.metres(
        0.686,
        0.686,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      barrier: AutoMovieArchetypeBand.metres(
        0.838,
        0.838,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      reach: AutoMovieArchetypeBand.metres(
        0.416,
        0.416,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      arm: AutoMovieArchetypeBand.metres(
        0.032,
        0.032,
        AutoMovieArchetypeGateData.TRILOCK,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        60,
        100,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    speedGate: {
      width: AutoMovieArchetypeBand.metres(
        0.106,
        0.106,
        AutoMovieArchetypeGateData.SPEEDLANE,
      ),
      height: AutoMovieArchetypeBand.metres(
        1.035,
        1.035,
        AutoMovieArchetypeGateData.SPEEDLANE,
      ),
      length: AutoMovieArchetypeBand.metres(
        1.776,
        1.776,
        AutoMovieArchetypeGateData.SPEEDLANE,
      ),
      barrier: AutoMovieArchetypeBand.metres(
        0.94,
        0.94,
        AutoMovieArchetypeGateData.SPEEDLANE,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        150,
        250,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  };
}
