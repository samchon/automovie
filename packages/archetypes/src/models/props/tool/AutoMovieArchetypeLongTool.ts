import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { ILongImplementDrawKindModels } from "../../../internal/hand-tool-geometry/ILongImplementDrawKindModels";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { HAND_TOOL_DRAW_GRIP } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_GRIP";
import { LONG_IMPLEMENT_DRAW_BANDS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_KINDS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_KINDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawAffordance } from "../../../internal/hand-tool-geometry/LongImplementDrawAffordance";
import type { LongImplementDrawBands } from "../../../internal/hand-tool-geometry/LongImplementDrawBands";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import type { LongImplementDrawFigures } from "../../../internal/hand-tool-geometry/LongImplementDrawFigures";
import type { LongImplementDrawKind } from "../../../internal/hand-tool-geometry/LongImplementDrawKind";
import type { LongImplementDrawModel } from "../../../internal/hand-tool-geometry/LongImplementDrawModel";
import { createLongToolArchetype } from "../../../internal/hand-tool-geometry/createLongToolArchetype";
import { AutoMovieArchetypeStageAtlatl } from "../equipment/AutoMovieArchetypeStageAtlatl";
import { AutoMovieArchetypeStageSling } from "../equipment/AutoMovieArchetypeStageSling";
import { AutoMovieArchetypeStageSpongeRammer } from "../equipment/AutoMovieArchetypeStageSpongeRammer";
import { AutoMovieArchetypeStageTrailHandspike } from "../equipment/AutoMovieArchetypeStageTrailHandspike";
import { AutoMovieArchetypeStageWorm } from "../equipment/AutoMovieArchetypeStageWorm";
import { AutoMovieArchetypeBroom } from "./AutoMovieArchetypeBroom";
import { AutoMovieArchetypeFishingRod } from "./AutoMovieArchetypeFishingRod";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypeMop } from "./AutoMovieArchetypeMop";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

/** Declares any tool on a long shaft by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeLongTool {
  /**
   * Read a saved long implement recipe and call the producer for its kind.
   *
   * @param params The saved kind, fixed values, optional identifier and model
   *   when applicable.
   * @param seed Select omitted catalogue measurements.
   * @returns The selected declaration.
   */
  export function create(
    params: AutoMovieArchetypeLongTool.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLongTool.Affordance,
    AutoMovieArchetypeLongTool.Dimension
  > {
    return createLongToolArchetype(params, seed);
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
  export type Kind = LongImplementDrawKind;

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = LONG_IMPLEMENT_DRAW_KINDS;

  /**
   * A fishing rod's grip length where its author states none, metres: the 120 mm
   * CCOHS recommends for a tool handle
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html).
   */
  export const ROD_GRIP: number = HAND_TOOL_DRAW_GRIP;

  /**
   * The affordance ids across the long tools; each kind builds the subset its
   * own producer lists and places:
   *
   * - `grip`: the shaft or staff, a bar both hands hold at places along it, or a
   *   single hand's hold: a shovel's D grip, a fishing rod's butt, a sling's
   *   finger loop or an atlatl's handle.
   * - `supportGrip`: a shovel's shaft, which the other hand holds.
   * - `step`: the tread over a shovel's blade, where a foot drives it.
   * - `tilt`, `roll`: the two hinges of a mop's pad.
   * - `lean`: the hinge about which a broom's bristles lean, if they do.
   * - `edge`: an axe's edge toward `+Z`.
   * - `upperGrip`, `lowerGrip`: a broom's or mop's two hand places on its shaft.
   * - `face`: the working end: a broom's, mop's or shovel's face down onto the
   *   ground, a rammer head's or handspike's lower
   *   end, or a worm's point.
   * - `tip`: a fishing rod's end, or a sponge and rammer's sponge end.
   * - `rammer`, `sponge`: a sponge and rammer's two heads by name, the same
   *   places as its `face` and `tip`.
   * - `release`: a sling's release knot, let go to throw.
   * - `pouch`: a sling's pouch, where the stone sits.
   * - `spur`: an atlatl's hook, whose groove takes the dart's butt.
   */
  export type Affordance = LongImplementDrawAffordance;

  /** The dimensions the long tools draw or derive, across every kind. */
  export type Dimension = LongImplementDrawDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LONG_IMPLEMENT_DRAW_UNITS;

  /** The parameters of a saved long implement recipe: the kind and its choices. */
  export type IParams = ILongImplementDrawParams;

  /** A model's read figures, by dimension. */
  export type Figures = LongImplementDrawFigures;

  /** The name of a model read for some kind. */
  export type Model = LongImplementDrawModel;

  /** The figures of each read model, by kind. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<ILongImplementDrawKindModels[K], Figures>>;
  }> = LONG_IMPLEMENT_DRAW_MODELS;

  /** The band of each free dimension, by kind. */
  export const BANDS: LongImplementDrawBands = LONG_IMPLEMENT_DRAW_BANDS;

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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
