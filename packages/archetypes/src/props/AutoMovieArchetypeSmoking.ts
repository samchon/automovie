import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { SmokingPropDraw } from "./internal/SmokingPropDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { SmokingPropDrawData } from "./internal/SmokingPropDrawData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeCigarette } from "./AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeLighter } from "./AutoMovieArchetypeLighter";

/** Public operations for Auto Movie Archetype Smoking. */
export namespace AutoMovieArchetypeSmoking {
  /**
   * Read a saved smoking prop recipe and call the producer for its kind.
   *
   * @param params The saved kind, fixed values, optional identifier and model
   *   when applicable.
   * @param seed The seed that draws the saved dimensions and model, or
   *   undefined for the original defaults.
   * @returns The selected prop in its original frame.
   * @throws {AutoMovieArchetypeRefusal} When the model or a fixed parameter
   *   lies outside its admitted recipe.
   */
  export function create(
    params: AutoMovieArchetypeSmoking.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSmoking.Affordance,
    AutoMovieArchetypeSmoking.Dimension
  > {
    const kind: AutoMovieArchetypeSmoking.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    return AutoMovieArchetypeSmoking.PRODUCERS[kind](params, seed);
  }

  /**
   * The kinds: `cigarette` (`AutoMovieArchetypeCigarette`) and `lighter`, a
   * pocket lighter (`AutoMovieArchetypeLighter`).
   */
  export type Kind = SmokingPropDraw.Kind;

  /** The original kinds for the saved smoking prop recipe. */
  export const KINDS: readonly SmokingPropDraw.Kind[] = [
    "cigarette",
    "lighter",
  ];

  /**
   * The affordance ids across both kinds; see
   * `AutoMovieArchetypeCigarette.Affordance` and
   * `AutoMovieArchetypeLighter.Affordance` for their places:
   *
   * - `grip`: a cigarette's pinch just beyond its filter, or the hand round a
   *   lighter's body.
   * - `mouth`: a cigarette's filter end, which the lips take.
   * - `flame`: where the fire is: a cigarette's lit end, or the point above a
   *   lighter's top where its flame stands.
   * - `wheel`: a lighter's spark wheel, a knob the thumb rolls a quarter turn.
   * - `valve`: a lighter's gas lever, a button the thumb presses 3 mm.
   */
  export type Affordance = SmokingPropDraw.Affordance;

  /** The original dimension for the saved smoking prop recipe. */
  export type Dimension = SmokingPropDraw.Dimension;

  /** The original units for the saved smoking prop recipe. */
  export const UNITS: Readonly<
    Record<SmokingPropDraw.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    diameter: "m",
    width: "m",
    filter: "m",
    mass: "kg",
  };

  /** The original iparams for the saved smoking prop recipe. */
  export type IParams = SmokingPropDraw.IParams;

  /** The original figures for the saved smoking prop recipe. */
  export type Figures = SmokingPropDraw.Figures;

  /** The original model for the saved smoking prop recipe. */
  export type Model = SmokingPropDraw.Model;

  /** The original models for the saved smoking prop recipe. */
  export const MODELS: Readonly<{
    [SmokingPropDraw.K in SmokingPropDraw.Kind]?: Readonly<
      Record<
        SmokingPropDraw.IKindModels[SmokingPropDraw.K],
        SmokingPropDraw.Figures
      >
    >;
  }> = {
    lighter: {
      J26: { length: 0.082, diameter: 0.015, width: 0.025, mass: 0.024667 },
      J25: { length: 0.062, diameter: 0.011, width: 0.022, mass: 0.013 },
    },
  };

  /** The original bands for the saved smoking prop recipe. */
  export const BANDS: Readonly<
    Record<
      SmokingPropDraw.Kind,
      Readonly<
        Partial<Record<SmokingPropDraw.Dimension, IAutoMovieArchetypeBand>>
      >
    >
  > = {
    cigarette: {
      length: AutoMovieArchetypeBand.metres(
        0.07,
        0.1,
        SmokingPropDrawData.CIGARETTE,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.0079,
        0.0079,
        SmokingPropDrawData.CIGARETTE,
        true,
      ),
      filter: AutoMovieArchetypeBand.metres(
        0.02,
        0.027,
        SmokingPropDrawData.CIGARETTE,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.0008,
        0.001,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    lighter: {},
  };

  /** The named producer selected by each saved kind. */
  export const PRODUCERS = {
    cigarette: AutoMovieArchetypeCigarette.create,
    lighter: AutoMovieArchetypeLighter.create,
  } as const satisfies Readonly<
    Record<AutoMovieArchetypeSmoking.Kind, unknown>
  >;
}
