import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { HAND_TOOL_DRAW_BANDS } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_BLADE_DEPTH } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BLADE_DEPTH";
import { HAND_TOOL_DRAW_BOWL } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_BOWL";
import { HAND_TOOL_DRAW_GRIP } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_GRIP";
import { HAND_TOOL_DRAW_KINDS } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_KINDS";
import { HAND_TOOL_DRAW_KNIFE_THICKNESS } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_KNIFE_THICKNESS";
import { HAND_TOOL_DRAW_MODELS } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_MODELS";
import { HAND_TOOL_DRAW_TINES } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_TINES";
import { HAND_TOOL_DRAW_UNITS } from "../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawAffordance } from "../../internal/hand-tool-geometry/HandToolDrawAffordance";
import type { HandToolDrawBands } from "../../internal/hand-tool-geometry/HandToolDrawBands";
import type { HandToolDrawDimension } from "../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { HandToolDrawFigures } from "../../internal/hand-tool-geometry/HandToolDrawFigures";
import type { HandToolDrawKind } from "../../internal/hand-tool-geometry/HandToolDrawKind";
import type { HandToolDrawModel } from "../../internal/hand-tool-geometry/HandToolDrawModel";
import type { IHandToolDrawKindModels } from "../../internal/hand-tool-geometry/IHandToolDrawKindModels";
import type { IHandToolDrawParams } from "../../internal/hand-tool-geometry/IHandToolDrawParams";
import type { IHandToolDrawTines } from "../../internal/hand-tool-geometry/IHandToolDrawTines";
import { createToolArchetype } from "../../internal/hand-tool-geometry/createToolArchetype";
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

  /** The original kinds for the saved tool recipe. */
  export const KINDS: readonly Kind[] = HAND_TOOL_DRAW_KINDS;

  /** The original knife_thickness for the saved tool recipe. */
  export const KNIFE_THICKNESS: number = HAND_TOOL_DRAW_KNIFE_THICKNESS;

  /** The original tines for the saved tool recipe. */
  export const TINES: Readonly<IHandToolDrawTines> = HAND_TOOL_DRAW_TINES;

  /** The original blade_depth for the saved tool recipe. */
  export const BLADE_DEPTH: number = HAND_TOOL_DRAW_BLADE_DEPTH;

  /** The original grip for the saved tool recipe. */
  export const GRIP: number = HAND_TOOL_DRAW_GRIP;

  /** The original bowl for the saved tool recipe. */
  export const BOWL: number = HAND_TOOL_DRAW_BOWL;

  /**
   * The affordance ids every kind builds; each kind's own producer states its
   * places:
   *
   * - `grip`: where the hand holds the tool: a power grip near a hammer's butt,
   *   across a saw's heel or round a screwdriver's handle, or a precision grip
   *   on a spoon's, fork's, ladle's or knife's handle.
   * - `face`: the working face: a hammer's head, a saw's teeth, a knife's edge, a
   *   spoon's or ladle's bowl, or the tip of a screwdriver's shank or a fork's
   *   tines.
   */
  export type Affordance = HandToolDrawAffordance;

  /** The original dimension for the saved tool recipe. */
  export type Dimension = HandToolDrawDimension;

  /** The original units for the saved tool recipe. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = HAND_TOOL_DRAW_UNITS;

  /** The original iparams for the saved tool recipe. */
  export type IParams = IHandToolDrawParams;

  /** The original figures for the saved tool recipe. */
  export type Figures = HandToolDrawFigures;

  /** The original model for the saved tool recipe. */
  export type Model = HandToolDrawModel;

  /** The original models for the saved tool recipe. */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<Record<IHandToolDrawKindModels[K], Figures>>;
  }> = HAND_TOOL_DRAW_MODELS;

  /** The original bands for the saved tool recipe. */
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
