import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBarbellData } from "../internal/load-models/AutoMovieArchetypeBarbellData";

import { createBarbellArchetype } from "../internal/load-models/createBarbellArchetype";

/** Constructs the barbell archetype from its recipe. */
export namespace AutoMovieArchetypeBarbell {
  /**
   * The kinds of bar, by the IWF's rules:
   *
   * - `mens`: the men's bar, 2.2 m long, 28 mm thick and 20 kg.
   * - `womens`: the women's bar, 2.01 m long, 25 mm thick and 15 kg.
   */
  export type Kind = "mens" | "womens";

  /**
   * The affordance ids:
   *
   * - `gripLeft`: where the left hand holds the shaft, on `+X`, taken from the
   *   `-Z` side.
   * - `gripRight`: where the right hand holds it, on `-X`.
   */
  export type Affordance = "gripLeft" | "gripRight";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the whole bar, end to end.
   * - `diameter`: the shaft where it is gripped.
   * - `mass`: the bar alone, kilograms.
   * - `grip`: between the middles of the two hands.
   * - `load`: the discs and collar on each side, kilograms; 0 is the empty bar.
   */
  export type Dimension = "length" | "diameter" | "mass" | "grip" | "load";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which bar. */
    kind: Kind;

    /** The model's id, unique in a scene; `barbell` when absent. */
    id?: string;
  }

  /**
   * A weightlifting barbell: a steel bar with a sleeve at each end, and the
   * discs loaded on the sleeves when a load is given.
   *
   * The bar lies along `X`, its middle at the origin, its axis a disc's radius
   * above nothing: the origin is on the bar's axis, so a scene that rests it on
   * the floor places it a loaded disc's radius up. `gripLeft` (on `+X`) and
   * `gripRight` are where the two hands hold it, taken from the `-Z` side,
   * `grip` apart.
   *
   * @param params The kind, any dimension the author fixes, and the load.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The barbell.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeBarbell.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBarbell.Affordance,
    AutoMovieArchetypeBarbell.Dimension
  > {
    return createBarbellArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["mens", "womens"];

  /**
   * The distance between the inner collars, metres (IWF, the rules on the
   * barbell).
   */
  export const BETWEEN: number = 1.31;

  /** A sleeve's diameter, metres (IWF, the rules on the barbell). */
  export const SLEEVE: number = 0.05;

  /** The largest disc's diameter, metres (IWF, the rules on the barbell). */
  export const DISC: number = 0.45;

  /**
   * The inner collar's width, which the first disc sits against, metres (IWF,
   * the rules on the barbell: 30 mm).
   */
  export const SHOULDER: number = 0.03;

  /**
   * A disc stack's thickness per kilogram of load on its side, metres. An
   * estimate, not read at a source: a 25 kg competition disc is about 67 mm
   * thick.
   */
  export const THICK: number = 0.0027;

  /**
   * The run of the shaft one hand takes, metres. An estimate, not read at a
   * source.
   */
  export const HAND: number = 0.12;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    diameter: "m",
    mass: "kg",
    grip: "m",
    load: "kg",
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    mens: {
      length: AutoMovieArchetypeBand.metres(
        2.2,
        2.2,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.028,
        0.028,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        20,
        20,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      grip: AutoMovieArchetypeBarbellData.GRIP,
      load: AutoMovieArchetypeBarbellData.LOAD,
    },
    womens: {
      length: AutoMovieArchetypeBand.metres(
        2.01,
        2.01,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.025,
        0.025,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        15,
        15,
        AutoMovieArchetypeBarbellData.IWF,
      ),
      grip: AutoMovieArchetypeBarbellData.GRIP,
      load: AutoMovieArchetypeBarbellData.LOAD,
    },
  };
}
