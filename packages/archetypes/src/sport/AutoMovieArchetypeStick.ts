import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { StickBuildData } from "./internal/StickBuildData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the stick archetype from its recipe. */
export namespace AutoMovieArchetypeStick {
  /**
   * Reads a saved stick recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed The seed used by the selected producer.
   * @returns The original model and its contacts.
   * @throws {AutoMovieArchetypeRefusal} When the saved kind, choice or
   *   dimension cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeStick.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStick.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    const kind: AutoMovieArchetypeStick.Kind = params.kind;
    return AutoMovieArchetypeStick.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds of stick, each built by its own producer:
   *
   * - `iceHockey`: an ice hockey stick, `AutoMovieArchetypeIceHockeyStick`.
   * - `fieldHockey`: a field hockey stick, `AutoMovieArchetypeFieldHockeyStick`.
   * - `lacrosse`: a lacrosse crosse, `AutoMovieArchetypeLacrosseCrosse`.
   * - `cricketBat`: a cricket bat, `AutoMovieArchetypeCricketBat`.
   */
  export type Kind = "iceHockey" | "fieldHockey" | "lacrosse" | "cricketBat";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "iceHockey",
    "fieldHockey",
    "lacrosse",
    "cricketBat",
  ];

  /**
   * The affordance ids:
   *
   * - `grip`: where both hands hold the stick.
   * - `blade`: the striking face, its `+Y` out of it.
   * - `pocket`, `scoop`: the lacrosse ball's rest socket and the front edge of
   *   the head.
   */
  export type Affordance = "grip" | "blade" | "pocket" | "scoop";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the striking end's bottom to the shaft's or handle's top.
   * - `head`: an ice hockey blade's height, a field hockey head's height, a
   *   cricket bat blade's length.
   * - `reach`: an ice hockey blade's length from the heel.
   * - `width`, `depth`: an ice hockey shaft's section, a field hockey stick's
   *   diameter, a cricket bat blade's width and depth.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "head"
    | "reach"
    | "width"
    | "depth"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeStick.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    length: "m",
    head: "m",
    reach: "m",
    width: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which stick. */
    kind: Kind;

    /** The model's id, unique in a scene; `stick` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeStick.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeStick.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    iceHockey: {
      length: AutoMovieArchetypeBand.metres(
        1.63,
        1.63,
        `${StickBuildData.IIHF}; the model takes the limit`,
      ),
      head: AutoMovieArchetypeBand.metres(0.05, 0.076, StickBuildData.IIHF),
      reach: AutoMovieArchetypeBand.metres(
        0.32,
        0.32,
        `${StickBuildData.IIHF}; the model takes the limit`,
      ),
      width: AutoMovieArchetypeBand.metres(
        0.03,
        0.03,
        `${StickBuildData.IIHF}; the model takes the limit`,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.025,
        0.025,
        `${StickBuildData.IIHF}; the model takes the limit`,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.4,
        0.6,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    fieldHockey: {
      length: AutoMovieArchetypeBand.metres(
        1.05,
        1.05,
        `${StickBuildData.FIH}; the model takes the limit`,
      ),
      head: AutoMovieArchetypeBand.metres(0.1, 0.1, StickBuildData.FIH),
      width: AutoMovieArchetypeBand.metres(
        0.051,
        0.051,
        `${StickBuildData.FIH}; the model takes the ring`,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.737,
        `${StickBuildData.FIH}: at most 737 g; the lower end is ${AutoMovieArchetypeBand.TYPICAL_MASS}`,
        true,
      ),
    },
    lacrosse: {
      length: AutoMovieArchetypeBand.metres(0.9, 1.1, StickBuildData.SIXES),
      head: AutoMovieArchetypeBand.metres(0.254, 0.254, StickBuildData.SIXES),
      width: AutoMovieArchetypeBand.metres(0.15, 0.15, StickBuildData.SIXES),
      depth: AutoMovieArchetypeBand.metres(
        0.025,
        0.03,
        "Coarse shaft diameter for grip placement",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.28,
        0.45,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    cricketBat: {
      length: AutoMovieArchetypeBand.metres(
        0.9652,
        0.9652,
        `${StickBuildData.MCC}; the model takes the limit`,
      ),
      head: AutoMovieArchetypeBand.metres(
        0.9652 * 0.48,
        0.9652 * 0.48,
        `${StickBuildData.MCC}: the blade the length less the handle's greatest 52%`,
      ),
      width: AutoMovieArchetypeBand.metres(
        0.108,
        0.108,
        `${StickBuildData.MCC}; the model takes the limit`,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.067,
        0.067,
        `${StickBuildData.MCC}; the model takes the limit`,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.1,
        1.4,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  };

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `iceHockey` selector. */
    iceHockey: typeof AutoMovieArchetypeIceHockeyStick.create;

    /** The named producer for the saved `fieldHockey` selector. */
    fieldHockey: typeof AutoMovieArchetypeFieldHockeyStick.create;

    /** The named producer for the saved `lacrosse` selector. */
    lacrosse: typeof AutoMovieArchetypeLacrosseCrosse.create;

    /** The named producer for the saved `cricketBat` selector. */
    cricketBat: typeof AutoMovieArchetypeCricketBat.create;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    iceHockey: AutoMovieArchetypeIceHockeyStick.create,
    fieldHockey: AutoMovieArchetypeFieldHockeyStick.create,
    lacrosse: AutoMovieArchetypeLacrosseCrosse.create,
    cricketBat: AutoMovieArchetypeCricketBat.create,
  };
}
