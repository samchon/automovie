import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeKendoArmourData } from "../internal/wearable-geometry/AutoMovieArchetypeKendoArmourData";

import {
  createKendoArmourArchetype,
} from "../internal/sport-implements/kendoArmourOperations";

/** Constructs the kendo armour archetype from its recipe. */
export namespace AutoMovieArchetypeKendoArmour {
  /**
   * A piece of kendo armour (bogu), worn on one body region: the helmet
   * (`men`), the trunk protector (`do`), the padded gauntlet (`kote`) or the
   * waist flaps (`tare`).
   *
   * Each piece stands as worn by a body standing at the origin facing `+Z`,
   * `+Y` up and the wearer's left toward `+X`. `wear` is the socket the body
   * region goes into, `+Y` toward it: the men's padded inside top rests on the
   * head's crown, the do's inside centre on the solar plexus, the kote's inside
   * back on the back of the hand with the fingers along `+Y`, and the tare's
   * belt on the lower abdomen. The struck regions the rules name are surfaces
   * facing out of the piece: the men's top (`men`) and its throat flap
   * (`tsuki`), the do's right and left sides (`migiDo`, `hidariDo`) and the
   * kote's wrist cuff (`kote`). The tare is protection and names none.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The piece.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeKendoArmour.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeKendoArmour.Affordance,
    AutoMovieArchetypeKendoArmour.Dimension
  > {
    return createKendoArmourArchetype(params, seed);
  }

  /**
   * The pieces of the armour (bogu):
   *
   * - `men`: the helmet with its grille and throat flap.
   * - `do`: the breastplate.
   * - `kote`: a padded glove.
   * - `tare`: the waist protector.
   */
  export type Kind = "men" | "do" | "kote" | "tare";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["men", "do", "kote", "tare"];

  /** The padding, grille and plate thickness, metres: an estimate. */
  export const PAD: number = 0.02;

  /**
   * The affordance ids:
   *
   * - `wear`: the socket the body region goes into, `+Y` toward it.
   * - `men`: the men's top, the struck head region, facing up.
   * - `tsuki`: the men's throat flap, the thrust region, facing forward.
   * - `migiDo`, `hidariDo`: the do's right and left sides, facing out and
   *   forward.
   * - `kote`: the kote's wrist cuff on the back of the hand's side.
   *
   * The struck regions are the rules' datotsu-bui (FIK, Article 14).
   */
  export type Affordance =
    | "wear"
    | "men"
    | "tsuki"
    | "migiDo"
    | "hidariDo"
    | "kote";

  /** The struck regions a valid strike or thrust lands on, in the rules' order. */
  export const STRUCK: readonly Affordance[] = [
    "men",
    "kote",
    "migiDo",
    "hidariDo",
    "tsuki",
  ];

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: the men's shell across, the do's and the tare's front across, the
   *   kote's mitten across.
   * - `height`: the men from the throat flap's foot to its top, the do's and a
   *   tare flap's height, the kote from cuff to fingertip.
   * - `depth`: the men front to back, the do's standing off the solar plexus, the
   *   tare's belt off the abdomen, the kote's mitten thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "width" | "height" | "depth" | "mass";

  /** Each dimension's unit, which its band shares. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which piece. */
    kind: Kind;

    /** The model's id, unique in a scene; `kendo <kind>` names it when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind; all estimates. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    men: {
      width: AutoMovieArchetypeBand.metres(
        0.24,
        0.27,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.3,
        0.34,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.26,
        0.3,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.2,
        1.8,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
    },
    do: {
      width: AutoMovieArchetypeBand.metres(
        0.36,
        0.42,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.4,
        0.46,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.06,
        0.1,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.2,
        2,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
    },
    kote: {
      width: AutoMovieArchetypeBand.metres(
        0.1,
        0.12,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.3,
        0.36,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.09,
        0.11,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.25,
        0.4,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
    },
    tare: {
      width: AutoMovieArchetypeBand.metres(
        0.4,
        0.48,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      height: AutoMovieArchetypeBand.metres(
        0.22,
        0.27,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.02,
        0.04,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.9,
        AutoMovieArchetypeKendoArmourData.UNREAD,
        true,
      ),
    },
  };

  /** The rule source of the struck regions. */
  export const SOURCE: string = AutoMovieArchetypeKendoArmourData.FIK;
}
