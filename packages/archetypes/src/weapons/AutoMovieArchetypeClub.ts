import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { ArchetypeDraw } from "../core/internal/ArchetypeDraw";
import { AutoMovieArchetypeBaseballBat } from "../sport/AutoMovieArchetypeBaseballBat";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { ClubBuildData } from "./internal/ClubBuildData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the club archetype from its recipe. */
export namespace AutoMovieArchetypeClub {
  /**
   * Reads a saved club recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed The seed used by the selected producer.
   * @returns The original model and its contacts.
   * @throws {AutoMovieArchetypeRefusal} When the saved kind, choice or
   *   dimension cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeClub.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeClub.Affordance,
    AutoMovieArchetypeClub.Dimension
  > {
    const kind: AutoMovieArchetypeClub.Kind = params.kind;

    // The stored input can carry any former choice. The selected draw admits only its own profile.
    // The saved input spans every variant, so each variant narrows its own kind
    // and model against the lists it makes before it draws.
    const variants: Readonly<
      Record<
        AutoMovieArchetypeClub.Kind,
        (
          params: AutoMovieArchetypeClub.IParams,
          seed?: number,
        ) => AutoMovieArchetype<
          AutoMovieArchetypeClub.Affordance,
          AutoMovieArchetypeClub.Dimension
        >
      >
    > = {
      bat: (p, s) =>
        AutoMovieArchetypeBaseballBat.create(
          {
            ...p,
            model: ArchetypeDraw.admit("club", "model", p.model, [
              "s154",
              "s155",
              "t153",
              "t156",
            ] as const),
          },
          s,
        ),
      baton: (p, s) =>
        AutoMovieArchetypePracticeBaton.create(
          {
            ...p,
            model: ArchetypeDraw.admit("club", "model", p.model, [
              "mp24",
              "mp26",
            ] as const),
          },
          s,
        ),
    };
    return variants[kind](params, seed);
  }

  /**
   * The kinds of club: a maple baseball `bat` (`AutoMovieArchetypeBaseballBat`)
   * and a practice `baton` (`AutoMovieArchetypePracticeBaton`).
   */
  export type Kind = "bat" | "baton";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["bat", "baton"];

  /**
   * A bat's barrel length, metres: about 10 in (Nathan, Smith and Russell 2026,
   * Introduction).
   */
  export const BARREL: number = 10 * AutoMovieArchetypeUnits.INCH;

  /**
   * The striking place from the tip, metres: a bat's sweet spot, 5 to 6 in from
   * the barrel's tip (Nathan, Smith and Russell 2026, Introduction).
   */
  export const SWEET: number = 5.5 * AutoMovieArchetypeUnits.INCH;

  /**
   * A bat's knob diameter, metres: about 2.0 in, read off the profile plotted
   * in Nathan, Smith and Russell 2026, Figure 2, not a stated number.
   */
  export const KNOB: number = 2 * AutoMovieArchetypeUnits.INCH;

  /**
   * A bat's knob length along the bat, metres. An estimate, not read at a
   * source.
   */
  export const KNOB_LENGTH: number = 0.02;

  /**
   * The run of a bat's handle two hands take, one above the other, metres. An
   * estimate, not read at a source; a handle shorter than this above the knob
   * is held over all of it.
   */
  export const HANDS: number = 0.25;

  /**
   * The affordance ids:
   *
   * - `grip`: where the hands hold the club, taken from the `-Z` side: both hands
   *   on a bat's slender handle, over a run that starts at the top of the knob
   *   and is `HANDS` long or, on a shorter handle, ends where the first taper
   *   step begins, so the whole run has the handle's diameter; one hand near a
   *   baton's butt.
   * - `strike`: the place on the `+Z` side that meets what is hit, at a bat's
   *   sweet spot.
   */
  export type Affordance = "grip" | "strike";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the knob or butt to the tip.
   * - `diameter`: the barrel's, or a baton's, thickness.
   * - `handleDiameter`: a bat's handle.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "handleDiameter" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeClub.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    diameter: "m",
    handleDiameter: "m",
    mass: "kg",
  };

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
   * Each kind's models whole, the default first: the bats' length and weight in
   * Nathan, Smith and Russell, Studies of the Torpedo Bat, ISEA 2026, Table 1
   * (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf), and the
   * batons' lengths (https://www.defense-technology.com/?p=2138).
   */
  export const MODELS: typeof AutoMovieArchetypeClub.MODELS = {
    bat: {
      s154: {
        length: 35.2 * AutoMovieArchetypeUnits.INCH,
        mass: 33.9 * AutoMovieArchetypeUnits.OUNCE,
      },
      s155: {
        length: 35.1 * AutoMovieArchetypeUnits.INCH,
        mass: 34 * AutoMovieArchetypeUnits.OUNCE,
      },
      t153: {
        length: 35.2 * AutoMovieArchetypeUnits.INCH,
        mass: 34 * AutoMovieArchetypeUnits.OUNCE,
      },
      t156: {
        length: 35.1 * AutoMovieArchetypeUnits.INCH,
        mass: 34.5 * AutoMovieArchetypeUnits.OUNCE,
      },
    },
    baton: {
      mp24: { length: 24 * AutoMovieArchetypeUnits.INCH },
      mp26: { length: 26 * AutoMovieArchetypeUnits.INCH },
    },
  };

  /**
   * The parameters: the kind, the model, and any free dimension fixed to a
   * value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which club. */
    kind: K;

    /** Which of the kind's read models; picked from the seed when absent. */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `club` when absent. */
    id?: string;
  }

  /** The band of each free dimension a kind's model leaves, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeClub.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeClub.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    bat: {
      diameter: AutoMovieArchetypeBand.metres(
        2.5 * AutoMovieArchetypeUnits.INCH,
        2.61 * AutoMovieArchetypeUnits.INCH,
        `${ClubBuildData.RULE}; the lower end, 2.5 in, is an estimate`,
        true,
      ),
      handleDiameter: AutoMovieArchetypeBand.metres(
        0.9 * AutoMovieArchetypeUnits.INCH,
        0.025,
        "about 0.9 in at the handle's thinnest, read off the profile plotted in Nathan, Smith and Russell 2026, Figure 2 (https://baseball.physics.illinois.edu/ISEA2026-Torpedo-v7.pdf), not a stated number",
        true,
      ),
    },
    baton: {
      diameter: AutoMovieArchetypeBand.metres(
        1.25 * AutoMovieArchetypeUnits.INCH,
        1.25 * AutoMovieArchetypeUnits.INCH,
        ClubBuildData.BATON,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        13 * AutoMovieArchetypeUnits.OUNCE,
        21.6 * AutoMovieArchetypeUnits.OUNCE,
        "Monadnock 26 in wood baton, 13 oz, and MP26 polycarbonate baton, 21.6 oz, retailer listings",
        true,
      ),
    },
  };

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `bat` selector. */
    bat: typeof AutoMovieArchetypeBaseballBat.create;

    /** The named producer for the saved `baton` selector. */
    baton: typeof AutoMovieArchetypePracticeBaton.create;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    bat: AutoMovieArchetypeBaseballBat.create,
    baton: AutoMovieArchetypePracticeBaton.create,
  };
}
