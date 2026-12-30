import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareClipboardPart } from "../../../internal/hand-prop-parts/declareClipboardPart";
import { CLIPBOARD_COLORS } from "../../../internal/handheld-accessories/CLIPBOARD_COLORS";
import { CLIPBOARD_DRESS } from "../../../internal/handheld-accessories/CLIPBOARD_DRESS";
import { STATIONERY_DRAW_MODELS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_MODELS";
import { STATIONERY_DRAW_UNITS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { StationeryDrawFigures } from "../../../internal/handheld-accessories/StationeryDrawFigures";
import type { StationeryDrawModel } from "../../../internal/handheld-accessories/StationeryDrawModel";
import { createClipboardArchetype } from "../../../internal/handheld-accessories/createClipboardArchetype";
import { drawClipboardClip } from "../../../internal/handheld-accessories/drawClipboardClip";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a clipboard with a writing face, a near-edge pinch and a lever clip
 * across its far edge.
 */
export namespace AutoMovieArchetypeClipboard {
  /**
   * Build a level A4 clipboard with its near edge at model `+Z`.
   *
   * Both catalogue entries use a 232 by 349 millimetre board, 3 millimetres
   * thick; `size` states another board. The upper writing frame uses model `-Z`
   * as its head direction. The joint `clip` starts closed on the board and turns
   * until the clip's tail lies on it.
   *
   * Use `detail: "high"` to show the board's round corners and the bead rolled into the
   * clip's tail.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeClipboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClipboard.Affordance,
    StationeryDrawDimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createClipboardArchetype(board, seed),
      detail,
      CLIPBOARD_DRESS,
      drawClipboardClip,
    );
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
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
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
