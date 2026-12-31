import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { kindsOf } from "../../internal/templates/props-equipment/legacy/authored-measures/kindsOf";

import { declareClipboardPart } from "../../internal/templates/props-equipment/legacy/hand-prop-parts/declareClipboardPart";
import { CLIPBOARD_COLORS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/CLIPBOARD_COLORS";

import { STATIONERY_DRAW_MODELS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "../../internal/templates/props-equipment/legacy/handheld-accessories/STATIONERY_DRAW_UNITS";

import type { StationeryDrawFigures } from "../../internal/templates/props-equipment/legacy/handheld-accessories/StationeryDrawFigures";
import type { StationeryDrawModel } from "../../internal/templates/props-equipment/legacy/handheld-accessories/StationeryDrawModel";


export namespace AutoMovieArchetypeClipboard {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
  }
/**
   * The clipboard as a composable part, Esselte's `56055` where the author states no other.
   *
   * It lies as {@link create} lays it and has the same places and control. A catalogue mass
   * holds for the catalogue sizes, and any other clipboard weighs by its matter unless `kg`
   * states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClipboardPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the chosen catalogue entry, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The catalogue entry; `56055` when absent. */
    readonly model?: StationeryDrawModel;

    /** Mass of board and clip together, kilograms. */
    readonly kg?: number;
  }

  /** What of a clipboard has a colour of its own. */
  export type Colored = keyof typeof CLIPBOARD_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CLIPBOARD_COLORS;

  /** Optional scene ID and a recorded Esselte clipboard model or an own size. */
  export interface IParams extends IDetailOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `stationery`. */
    id?: string;
    /** Selects `56055` or `604037`. Supply a seed when omitting the model. */
    model?: StationeryDrawModel;
    /** An author's own board, in place of `model`. */
    size?: Readonly<ISize>;
    /** Sizes of the clip that differ from the estimated one. */
    clip?: Readonly<Partial<IClip>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A clipboard's board in metres and the whole clipboard's mass in kilograms. */
  export interface ISize {
    /** Across, along X. */
    width: number;
    /** From the near to the far edge, along Z. */
    length: number;
    /** The board alone, without the clip. */
    thickness: number;
    /** Board and clip together. */
    mass: number;
  }

  /** The clip's sizes, metres. */
  export interface IClip {
    /** Along the board's far edge. */
    clipWidth: number;
    /** From the hinge to the jaw's edge. */
    clipLength: number;
    /** The hinge's height over the board. */
    clipRise: number;
    /** From the hinge to the thumb's end; at least the rise. */
    clipTail: number;
    /** The tail's end over the hinge; a third of the tail when absent. */
    clipKick?: number;
    /** The sheet the clip is bent from. */
    clipThickness: number;
  }

  /**
   * Upward writing `face` and a precision `grip` at the `+Z` edge; the `clip`
   * hinge, the `clipLever` a thumb presses down and the `clipJaw` that lies on
   * the paper.
   */
  export type Affordance = "clip" | "clipJaw" | "clipLever" | "face" | "grip";

  /**
   * Board width in X, length in Z and thickness in Y and the clip's sizes, in
   * metres. Model mass is in kilograms.
   */
  export type Dimension = keyof IClip | keyof ISize;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<StationeryDrawModel>(STATIONERY_DRAW_MODELS.clipboard),
  } as const;

  /** Esselte's boards with their shared A4 size and their own masses. */
  export const MODELS: Readonly<Record<StationeryDrawModel, StationeryDrawFigures>> =
    STATIONERY_DRAW_MODELS.clipboard;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STATIONERY_DRAW_UNITS;
}
