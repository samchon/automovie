import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { createClubArchetype } from "../../internal/seeded-parameters/createClubArchetype";
import { CLUB_BUILD_HANDS } from "../../internal/stage-prop-geometry/CLUB_BUILD_HANDS";
import { CLUB_BUILD_MODELS } from "../../internal/stage-prop-geometry/CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "../../internal/stage-prop-geometry/CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "../../internal/stage-prop-geometry/CLUB_REFERENCE";
import { AutoMovieArchetypeBaseballBat } from "../sport/equipment/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";

/** Declares any club by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeClub {
  /**
   * Reads a saved club recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed Select an omitted catalogue row.
   * @returns The model declaration for the compiler.

   */
  export function create(
    params: AutoMovieArchetypeClub.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClub.Affordance,
    AutoMovieArchetypeClub.Dimension
  > {
    return createClubArchetype(params, seed);
  }

  /**
   * The kinds of club: a maple baseball `bat` (`AutoMovieArchetypeBaseballBat`)
   * and a practice `baton` (`AutoMovieArchetypePracticeBaton`).
   */
  export type Kind = "bat" | "baton";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    bat: true,
    baton: true,
  });

  /**
   * A bat's barrel length, metres: about 10 in (Nathan, Smith and Russell 2026,
   * Introduction).
   */
  export const BARREL: number = CLUB_REFERENCE.bat.barrelLength;

  /**
   * A bat's striking place from the tip, metres: its sweet spot, 5 to 6 in from
   * the barrel's tip (Nathan, Smith and Russell 2026, Introduction).
   */
  export const SWEET: number = CLUB_REFERENCE.bat.sweet;

  /**
   * A bat's knob diameter, metres: about 2.0 in, read off the profile plotted
   * in Nathan, Smith and Russell 2026, Figure 2, not a stated number.
   */
  export const KNOB: number = CLUB_REFERENCE.bat.knobDiameter;

  /** Authored length of a bat's knob along the bat, metres. */
  export const KNOB_LENGTH: number = CLUB_REFERENCE.bat.knobLength;

  /**
   * Authored run of a bat's handle two hands take, one above the other, metres.
   *
   * A handle shorter than this above the knob is held over all of it.
   */
  export const HANDS: number = CLUB_BUILD_HANDS;

  /**
   * The affordance ids:
   *
   * - `grip`: where the hands hold the club, taken from the `-Z` side: both hands
   *   on a bat's slender handle, over a run of `hands` that starts at the top of
   *   the knob; one hand near a baton's butt.
   * - `primaryGrip`, `supportGrip`: the separate halves of the baseball grip,
   *   nearest the barrel and knob respectively.
   * - `face`: the place on the `+Z` side that meets what is hit, at a bat's
   *   sweet spot.
   */
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face";

  /** The dimensions of either club, by the names its own family gives them. */
  export type Dimension =
    | AutoMovieArchetypeBaseballBat.Dimension
    | AutoMovieArchetypePracticeBaton.Dimension;

  /** What a dimension is, by kind, where the author states none. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = CLUB_REFERENCE;

  /** Each dimension's unit, which any model's figure for it shares. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CLUB_BUILD_UNITS;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The four maple bats S154, S155, T153 and T156. */
    bat: "s154" | "s155" | "t153" | "t156";

    /** The Monadnock MP24 and MP26 batons. */
    baton: "mp24" | "mp26";
  }

  /**
   * The read models: the four maple bats S154, S155, T153 and T156, and the
   * Monadnock MP24 and MP26 batons.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: the bats' length and weight in
   * Nathan, Smith and Russell, Studies of the Torpedo Bat, ISEA 2026, Table 1
   * (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf), and the
   * batons' lengths (https://www.defense-technology.com/?p=2138).
   */
  export const MODELS: Readonly<{
    [K in Kind]: Readonly<
      Record<
        IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeClub.Dimension, number>>>
      >
    >;
  }> = CLUB_BUILD_MODELS;

  /** The parameters: the kind, and what that kind's own family reads. */
  export type IParams = { [K in Kind]: IKindParams<K> }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export type IKindParams<K extends Kind> = {
    /** Which club. */
    kind: K;
  } & Parameters<IProducers[K]>[0];

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `bat` selector. */
    bat: (
      params: AutoMovieArchetypeBaseballBat.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBaseballBat.Affordance,
      AutoMovieArchetypeClub.Dimension
    >;

    /** The named producer for the saved `baton` selector. */
    baton: (
      params: AutoMovieArchetypePracticeBaton.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePracticeBaton.Affordance,
      AutoMovieArchetypeClub.Dimension
    >;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    bat: AutoMovieArchetypeBaseballBat.create,
    baton: AutoMovieArchetypePracticeBaton.create,
  };
}
