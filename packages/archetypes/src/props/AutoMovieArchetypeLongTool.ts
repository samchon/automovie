import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";
import { AutoMovieArchetypeStageAtlatl } from "./AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStageSling } from "./AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "./AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";
import { LongImplementDraw } from "./internal/LongImplementDraw";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { Throwers } from "./internal/Throwers";
import { FIELD_IMPLEMENTS } from "./constants/FIELD_IMPLEMENTS";
import { ForestAxe } from "./internal/ForestAxe";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { LongImplementDrawData } from "./internal/LongImplementDrawData";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the long tool archetype from its recipe. */
export namespace AutoMovieArchetypeLongTool {
  /**
   * Read a saved long implement recipe and call the producer for its kind.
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
    params: AutoMovieArchetypeLongTool.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  > {
    const kind: AutoMovieArchetypeLongTool.Kind = params.kind;

    // The saved input spans every variant. The selected producer checks its original recipe.
    return AutoMovieArchetypeLongTool.PRODUCERS[kind](params, seed);
  }

  /* Compatibility tables and types for saved long implement recipes. */
  /**
   * The kinds, each built by its own producer: `broom`
   * (`AutoMovieArchetypeBroom`), `mop` (`AutoMovieArchetypeMop`), `shovel`
   * (`AutoMovieArchetypeShovel`), `forestAxe` (`AutoMovieArchetypeForestAxe`),
   * `fishingRod` (`AutoMovieArchetypeFishingRod`), a field gun's
   * `spongeRammer`, `worm` and `trailHandspike`
   * (`AutoMovieArchetypeStageSpongeRammer`, `AutoMovieArchetypeStageWorm`,
   * `AutoMovieArchetypeStageTrailHandspike`), and the throwers `sling`
   * (`AutoMovieArchetypeStageSling`) and `atlatl`
   * (`AutoMovieArchetypeStageAtlatl`).
   */
  export type Kind = LongImplementDraw.Kind;

  /** The original kinds for the saved long implement recipe. */
  export const KINDS: readonly LongImplementDraw.Kind[] = [
    "broom",
    "mop",
    "shovel",
    "forestAxe",
    "fishingRod",
    "spongeRammer",
    "worm",
    "trailHandspike",
    "sling",
    "atlatl",
  ];

  /** The original rod_grip for the saved long implement recipe. */
  export const ROD_GRIP: number =
    0.12;

  /** The original head_width for the saved long implement recipe. */
  export const HEAD_WIDTH: number =
    0.3;

  /** The original blade_width for the saved long implement recipe. */
  export const BLADE_WIDTH: number =
    0.22;

  /** The original d_grip for the saved long implement recipe. */
  export const D_GRIP: number =
    0.11;

  /**
   * The affordance ids across the long tools; each kind builds the subset its
   * own producer lists and places:
   *
   * - `shaft`: the shaft or staff, a bar both hands hold at places along it.
   * - `grip`: a single hand's hold: a shovel's D grip, a fishing rod's butt, a
   *   sling's finger loop or an atlatl's handle.
   * - `upperGrip`, `lowerGrip`: a mop's two hand places on its shaft.
   * - `face`: the working end: a broom's, mop's or shovel's face down onto the
   *   ground, an axe's edge toward `+Z`, a rammer head's or handspike's lower
   *   end, or a worm's point.
   * - `tip`: a fishing rod's end, or a sponge and rammer's sponge end.
   * - `rammer`, `sponge`: a sponge and rammer's two heads by name, the same
   *   places as its `face` and `tip`.
   * - `release`: a sling's release knot, let go to throw.
   * - `pouch`: a sling's pouch, where the stone sits.
   * - `spur`: an atlatl's hook, whose groove takes the dart's butt.
   */
  export type Affordance = LongImplementDraw.Affordance;

  /** The original dimension for the saved long implement recipe. */
  export type Dimension = LongImplementDraw.Dimension;

  /** The original units for the saved long implement recipe. */
  export const UNITS: Readonly<
    Record<LongImplementDraw.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    shaftDiameter: "m",
    edge: "m",
    headLength: "m",
    headMass: "kg",
    pouchLength: "m",
    pouchWidth: "m",
    width: "m",
    spurSetback: "m",
    gripSetback: "m",
    launchSpeed: "m/s",
    mass: "kg",
  };

  /** The original iparams for the saved long implement recipe. */
  export type IParams = LongImplementDraw.IParams;

  /** The original figures for the saved long implement recipe. */
  export type Figures = LongImplementDraw.Figures;

  /** The original model for the saved long implement recipe. */
  export type Model = LongImplementDraw.Model;

  /** The original models for the saved long implement recipe. */
  export const MODELS: Readonly<{
    [LongImplementDraw.K in LongImplementDraw.Kind]?: Readonly<Record<LongImplementDraw.IKindModels[LongImplementDraw.K], LongImplementDraw.Figures>>;
  }> =
    {
    fishingRod: {
      NJX602MLFS: { length: 1.83, mass: 0.106 },
      NJX702MLFS: { length: 2.13, mass: 0.131 },
      NJX702MHFS: { length: 2.13, mass: 0.133 },
      NJX802MLFS: { length: 2.44, mass: 0.141 },
      NJX802MHFS: { length: 2.44, mass: 0.157 },
      NJX802HFS: { length: 2.44, mass: 0.165 },
      NJX902MLFS: { length: 2.74, mass: 0.178 },
    },
  };

  /** The original bands for the saved long implement recipe. */
  export const BANDS: Readonly<
    Record<LongImplementDraw.Kind, Readonly<Partial<Record<LongImplementDraw.Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    sling: Throwers.BANDS.sling,
    atlatl: Throwers.BANDS.atlatl,
    spongeRammer: FIELD_IMPLEMENTS.BANDS.spongeRammer,
    worm: FIELD_IMPLEMENTS.BANDS.worm,
    trailHandspike: FIELD_IMPLEMENTS.BANDS.trailHandspike,
    forestAxe: ForestAxe.BANDS,
    fishingRod: {
      shaftDiameter: AutoMovieArchetypeBand.metres(
        0.032,
        0.038,
        "no rod grip diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf), applied to a rod's grip",
        true,
      ),
    },
    broom: {
      length: AutoMovieArchetypeBand.metres(
        60 * AutoMovieArchetypeUnits.INCH,
        60 * AutoMovieArchetypeUnits.INCH + 0.08,
        `${LongImplementDrawData.HANDLES}; the head adds 8 cm`,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        (15 / 16) * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.HANDLES,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.9,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    mop: {
      length: AutoMovieArchetypeBand.metres(
        54 * AutoMovieArchetypeUnits.INCH,
        54 * AutoMovieArchetypeUnits.INCH + 0.03,
        `${LongImplementDrawData.HANDLES}; the head adds 3 cm`,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        (15 / 16) * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.HANDLES,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        0.5,
        0.9,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    shovel: {
      length: AutoMovieArchetypeBand.metres(
        41.5 * AutoMovieArchetypeUnits.INCH,
        46 * AutoMovieArchetypeUnits.INCH,
        LongImplementDrawData.SHOVEL,
        true,
      ),
      shaftDiameter: AutoMovieArchetypeBand.metres(
        0.032,
        0.038,
        "no shovel shaft diameter was found; the lower end of the 32 to 51 mm power grip band of NIOSH 2004-164 (https://www.cdc.gov/niosh/docs/2004-164/pdfs/2004-164.pdf)",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        4.5 * AutoMovieArchetypeUnits.POUND,
        5.6 * AutoMovieArchetypeUnits.POUND,
        LongImplementDrawData.SHOVEL,
        true,
      ),
    },
  };

  /** The named producer selected by each saved kind. */
  export const PRODUCERS = {
    broom: AutoMovieArchetypeBroom.create,
    mop: AutoMovieArchetypeMop.create,
    shovel: AutoMovieArchetypeShovel.create,
    forestAxe: AutoMovieArchetypeForestAxe.create,
    fishingRod: AutoMovieArchetypeFishingRod.create,
    spongeRammer: AutoMovieArchetypeStageSpongeRammer.create,
    worm: AutoMovieArchetypeStageWorm.create,
    trailHandspike: AutoMovieArchetypeStageTrailHandspike.create,
    sling: AutoMovieArchetypeStageSling.create,
    atlatl: AutoMovieArchetypeStageAtlatl.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;
}
