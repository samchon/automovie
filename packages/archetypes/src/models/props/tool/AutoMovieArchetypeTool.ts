import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { HAND_TOOL_DRAW_BANDS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_BLADE_DEPTH } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BLADE_DEPTH";
import { HAND_TOOL_DRAW_BOWL } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BOWL";
import { HAND_TOOL_DRAW_GRIP } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_GRIP";
import { HAND_TOOL_DRAW_KINDS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_KINDS";
import { HAND_TOOL_DRAW_KNIFE_THICKNESS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_KNIFE_THICKNESS";
import { HAND_TOOL_DRAW_MODELS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_TINES } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_TINES";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawAffordance } from "../../../internal/hand-tool-geometry/HandToolDrawAffordance";
import type { HandToolDrawBands } from "../../../internal/hand-tool-geometry/HandToolDrawBands";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { HandToolDrawFigures } from "../../../internal/hand-tool-geometry/HandToolDrawFigures";
import type { HandToolDrawKind } from "../../../internal/hand-tool-geometry/HandToolDrawKind";
import type { HandToolDrawModel } from "../../../internal/hand-tool-geometry/HandToolDrawModel";
import type { IHandToolDrawKindModels } from "../../../internal/hand-tool-geometry/IHandToolDrawKindModels";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import type { IHandToolDrawTines } from "../../../internal/hand-tool-geometry/IHandToolDrawTines";
import { createToolArchetype } from "../../../internal/hand-tool-geometry/createToolArchetype";
import { AutoMovieArchetypeStagePrimingWire } from "../equipment/AutoMovieArchetypeStagePrimingWire";
import { AutoMovieArchetypeFork } from "../household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeLadle } from "../household/AutoMovieArchetypeLadle";
import { AutoMovieArchetypeSpoon } from "../household/AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";
import { AutoMovieArchetypeHandSaw } from "./AutoMovieArchetypeHandSaw";
import { AutoMovieArchetypeScrewdriver } from "./AutoMovieArchetypeScrewdriver";
import { AutoMovieArchetypeTableKnife } from "./AutoMovieArchetypeTableKnife";

/** Constructs the tool archetype from its recipe. */
export namespace AutoMovieArchetypeTool {
  /**
   * Read a saved tool recipe and call the producer for its kind.
   *
   * @param params The saved kind, fixed values, optional identifier and model
   *   when applicable.
   * @param seed The seed that draws the saved dimensions and model, or
   *   undefined for the original defaults.
   * @returns The admitted model or independent authored input findings.

   */
  export function create(
    params: AutoMovieArchetypeTool.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeTool.Affordance,
    AutoMovieArchetypeTool.Dimension
  > {
    return createToolArchetype(params, seed);
  }

  /* Compatibility tables and types for saved tool recipes. */
  /**
   * The kinds, each built by its own producer: `hammer`
   * (`AutoMovieArchetypeHammer`), `saw`, a hand saw
   * (`AutoMovieArchetypeHandSaw`), `screwdriver`
   * (`AutoMovieArchetypeScrewdriver`), `spoon` (`AutoMovieArchetypeSpoon`),
   * `fork` (`AutoMovieArchetypeFork`), `ladle` (`AutoMovieArchetypeLadle`),
   * `knife`, a table knife (`AutoMovieArchetypeTableKnife`), and `primingWire`,
   * a gun crew's priming wire (`AutoMovieArchetypeStagePrimingWire`).
   */
  export type Kind = HandToolDrawKind;

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = HAND_TOOL_DRAW_KINDS;

  /** A table knife's thickness as a share of its blade width: an estimate. */
  export const KNIFE_THICKNESS: number = HAND_TOOL_DRAW_KNIFE_THICKNESS;

  /** A fork's tines plate, metres across `X` and along `Y`: an estimate. */
  export const TINES: Readonly<IHandToolDrawTines> = HAND_TOOL_DRAW_TINES;

  /** A hand saw's blade depth from back to tooth edge, metres: an estimate. */
  export const BLADE_DEPTH: number = HAND_TOOL_DRAW_BLADE_DEPTH;

  /**
   * The longest run a hand grips, metres: the 120 mm CCOHS recommends for a
   * tool handle
   * (https://www.ccohs.ca/oshanswers/ergonomics/handtools/tooldesign.html).
   * A shorter handle is gripped over its own length.
   */
  export const GRIP: number = HAND_TOOL_DRAW_GRIP;

  /** A spoon bowl's disc radius, metres: an estimate. */
  export const BOWL: number = HAND_TOOL_DRAW_BOWL;

  /**
   * The affordance ids every kind builds; each kind's own producer states its
   * places:
   *
   * - `grip`: where the hand holds the tool: a power grip near a hammer's butt,
   *   across a saw's heel or round a screwdriver's handle, or a precision grip
   *   on a spoon's, fork's, ladle's or knife's handle or a priming wire's ring.
   * - `face`: the working face: a hammer's head, a saw's teeth, a knife's edge, a
   *   spoon's or ladle's bowl, or the tip of a screwdriver's shank, a fork's
   *   tines or a priming wire's stem.
   */
  export type Affordance = HandToolDrawAffordance;

  /** The dimensions the tools draw or derive, across every kind. */
  export type Dimension = HandToolDrawDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HAND_TOOL_DRAW_UNITS;

  /** The parameters of a saved tool recipe: the kind and its choices. */
  export type IParams = IHandToolDrawParams;

  /** A model's read figures, by dimension. */
  export type Figures = HandToolDrawFigures;

  /** The name of a model read for some kind. */
  export type Model = HandToolDrawModel;

  /** The figures of each read model, by kind. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IHandToolDrawKindModels[K], Figures>>;
  }> = HAND_TOOL_DRAW_MODELS;

  /** The band of each free dimension, by kind. */
  export const BANDS: HandToolDrawBands = HAND_TOOL_DRAW_BANDS;

  /** The named producer selected by each saved kind. */
  export const PRODUCERS = {
    hammer: AutoMovieArchetypeHammer.create,
    saw: AutoMovieArchetypeHandSaw.create,
    screwdriver: AutoMovieArchetypeScrewdriver.create,
    spoon: AutoMovieArchetypeSpoon.create,
    fork: AutoMovieArchetypeFork.create,
    ladle: AutoMovieArchetypeLadle.create,
    knife: AutoMovieArchetypeTableKnife.create,
    primingWire: AutoMovieArchetypeStagePrimingWire.create,
  } as const satisfies Readonly<Record<Kind, unknown>>;
}
