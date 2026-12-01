import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { ArchetypeDraw } from "../core/internal/ArchetypeDraw";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";
import { AutoMovieArchetypeShavingRazor } from "./AutoMovieArchetypeShavingRazor";
import { AutoMovieArchetypeSqueezeTube } from "./AutoMovieArchetypeSqueezeTube";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";
import { GroomingPropDraw } from "./internal/GroomingPropDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { GroomingPropDrawData } from "./internal/GroomingPropDrawData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Replays six saved personal-care recipes through their named producers. */
export namespace AutoMovieArchetypeCareItem {
  /**
   * Build the personal-care prop selected by a saved recipe.
   *
   * @param params A saved kind, optional scene ID and applicable fixed
   *   measurements. Only tube and razor recipes use the model field.
   * @param seed Numeric seed for omitted values and models. Without it the
   *   default tube is `alltub13_5` and the default razor is `edwinJagger`.
   * @returns The named prop with its measured dimensions and local contacts.
   *   The default scene ID is `careItem`.
   * @throws {AutoMovieArchetypeRefusal} If the kind, chosen model or fixed
   *   value is inadmissible.
   */
  export function create(
    params: AutoMovieArchetypeCareItem.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCareItem.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    const kind: AutoMovieArchetypeCareItem.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    // The saved input spans every variant, so each variant narrows its own kind
    // and model against the lists it makes before it draws.
    const variants: Readonly<
      Record<
        AutoMovieArchetypeCareItem.Kind,
        (
          params: AutoMovieArchetypeCareItem.IParams,
          seed?: number,
        ) => AutoMovieArchetype<
          AutoMovieArchetypeCareItem.Affordance,
          AutoMovieArchetypeCareItem.Dimension
        >
      >
    > = {
      tissue: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypeTissue.create(rest, s),
      comb: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypeComb.create(rest, s),
      toothbrush: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypeToothbrush.create(rest, s),
      tube: (p, s) =>
        AutoMovieArchetypeSqueezeTube.create(
          {
            ...p,
            model: ArchetypeDraw.admit("careItem", "model", p.model, [
              "alltub13_5",
              "alltub19",
              "alltub22",
              "alltub25",
              "alltub28",
              "alltub30",
              "alltub35",
              "alltub38",
              "alltub40",
              "alltub50",
            ] as const),
          },
          s,
        ),
      razor: (p, s) =>
        AutoMovieArchetypeShavingRazor.create(
          {
            ...p,
            model: ArchetypeDraw.admit("careItem", "model", p.model, [
              "edwinJagger",
              "gilletteMach3",
            ] as const),
          },
          s,
        ),
      lipstick: ({ model: _model, ...rest }, s) =>
        AutoMovieArchetypeLipstick.create(rest, s),
    };
    return variants[kind](params, seed);
  }

  /* Compatibility tables and types for saved grooming prop recipes. */
  /**
   * The kinds, each built by its own producer: `tissue`
   * (`AutoMovieArchetypeTissue`), `comb` (`AutoMovieArchetypeComb`),
   * `toothbrush` (`AutoMovieArchetypeToothbrush`), `tube`, a squeeze tube
   * (`AutoMovieArchetypeSqueezeTube`), `razor`, a shaving razor
   * (`AutoMovieArchetypeShavingRazor`), and `lipstick`
   * (`AutoMovieArchetypeLipstick`).
   */
  export type Kind = GroomingPropDraw.Kind;

  /** The six accepted saved selectors in gallery order. */
  export const KINDS: readonly GroomingPropDraw.Kind[] = [
    "tissue",
    "comb",
    "toothbrush",
    "tube",
    "razor",
    "lipstick",
  ];

  /** Estimated razor head size in metres, 0.04 across X and 0.015 along Z. */
  export const CARTRIDGE: Readonly<GroomingPropDraw.ICartridge> = {
    width: 0.04,
    depth: 0.015,
  };

  /** Exposed length of the lipstick bullet in metres, 0.015. */
  export const BULLET: number = 0.015;

  /**
   * The affordance ids across the six kinds; each kind's own producer documents
   * its places:
   *
   * - `grip`: where the hand holds the item: a precision pinch through a tissue's
   *   thickness or across a lipstick's case, a lateral grip along a comb's
   *   spine, a power grip at a toothbrush's or razor's handle middle, or round
   *   a tube's body.
   * - `face`: the working face: a tissue's wiping face up, a comb's teeth down, a
   *   toothbrush's bristles up, a razor's cartridge up, a lipstick bullet's tip
   *   along its axis, or a tube's nozzle along its axis.
   * - `cap`: a tube's cap, a control turned two turns to open; only the tube has
   *   it.
   */
  export type Affordance = GroomingPropDraw.Affordance;

  /**
   * Length follows Z. Width and thickness use the selected prop's construction
   * frame. Lengths use metres and mass uses kilograms.
   */
  export type Dimension = GroomingPropDraw.Dimension;

  /** Units for the saved recipe's dimensions and model figures. */
  export const UNITS: Readonly<
    Record<GroomingPropDraw.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    thickness: "m",
    mass: "kg",
  };

  /**
   * Saved selector, optional scene ID, applicable finite measurements and tube
   * or razor model.
   */
  export type IParams = GroomingPropDraw.IParams;

  /** Recorded tube diameter or correlated razor length and mass. */
  export type Figures = GroomingPropDraw.Figures;

  /** Ten Alltub diameter IDs and the Edwin Jagger and Gillette Mach3 razor IDs. */
  export type Model = GroomingPropDraw.Model;

  /**
   * Tube diameters and whole razor measurements, with the default record first
   * for each kind.
   */
  export const MODELS: Readonly<{
    [GroomingPropDraw.K in GroomingPropDraw.Kind]?: Readonly<
      Record<
        GroomingPropDraw.IKindModels[GroomingPropDraw.K],
        GroomingPropDraw.Figures
      >
    >;
  }> = {
    tube: {
      alltub13_5: { width: 0.0135 },
      alltub19: { width: 0.019 },
      alltub22: { width: 0.022 },
      alltub25: { width: 0.025 },
      alltub28: { width: 0.028 },
      alltub30: { width: 0.03 },
      alltub35: { width: 0.035 },
      alltub38: { width: 0.038 },
      alltub40: { width: 0.04 },
      alltub50: { width: 0.05 },
    },
    razor: {
      edwinJagger: { length: 0.129, mass: 0.087 },
      gilletteMach3: {
        length: 5.4 * AutoMovieArchetypeUnits.INCH,
        mass: 0.035,
      },
    },
  };

  /** Allowed length bands in metres for each Alltub diameter. */
  export const TUBE_LENGTHS: Readonly<
    Partial<Record<GroomingPropDraw.Model, IAutoMovieArchetypeBand>>
  > = {
    alltub13_5: AutoMovieArchetypeBand.metres(
      0.045,
      0.16,
      `${GroomingPropDrawData.ALLTUB}: the 13.5 mm tube's lengths`,
    ),
    alltub19: AutoMovieArchetypeBand.metres(
      0.045,
      0.16,
      `${GroomingPropDrawData.ALLTUB}: the 19 mm tube's lengths`,
    ),
    alltub22: AutoMovieArchetypeBand.metres(
      0.075,
      0.125,
      `${GroomingPropDrawData.ALLTUB}: the 22 mm tube's lengths`,
    ),
    alltub25: AutoMovieArchetypeBand.metres(
      0.075,
      0.16,
      `${GroomingPropDrawData.ALLTUB}: the 25 mm tube's lengths`,
    ),
    alltub28: AutoMovieArchetypeBand.metres(
      0.075,
      0.19,
      `${GroomingPropDrawData.ALLTUB}: the 28 mm tube's lengths`,
    ),
    alltub30: AutoMovieArchetypeBand.metres(
      0.075,
      0.19,
      `${GroomingPropDrawData.ALLTUB}: the 30 mm tube's lengths`,
    ),
    alltub35: AutoMovieArchetypeBand.metres(
      0.075,
      0.181,
      `${GroomingPropDrawData.ALLTUB}: the 35 mm tube's lengths`,
    ),
    alltub38: AutoMovieArchetypeBand.metres(
      0.075,
      0.205,
      `${GroomingPropDrawData.ALLTUB}: the 38 mm tube's lengths`,
    ),
    alltub40: AutoMovieArchetypeBand.metres(
      0.06,
      0.2,
      `${GroomingPropDrawData.ALLTUB}: the 40 mm tube's lengths`,
    ),
    alltub50: AutoMovieArchetypeBand.metres(
      0.06,
      0.2,
      `${GroomingPropDrawData.ALLTUB}: the 50 mm tube's lengths`,
    ),
  };

  /**
   * Dimensions by saved kind. The selected tube diameter supplies its own
   * length band.
   */
  export const BANDS: typeof GroomingPropDraw.BANDS = GroomingPropDraw.BANDS;

  /**
   * Factory map from saved selectors to the corresponding narrow named
   * constructors.
   */
  export const PRODUCERS = {
    tissue: AutoMovieArchetypeTissue.create,
    comb: AutoMovieArchetypeComb.create,
    toothbrush: AutoMovieArchetypeToothbrush.create,
    tube: AutoMovieArchetypeSqueezeTube.create,
    razor: AutoMovieArchetypeShavingRazor.create,
    lipstick: AutoMovieArchetypeLipstick.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;
}
