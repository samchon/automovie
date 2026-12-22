import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PACKING_TOOLS_BANDS } from "../../../internal/packing-tools/PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_REFERENCE } from "../../../internal/packing-tools/PACKING_TOOLS_REFERENCE";
import { PACKING_TOOLS_UNITS } from "../../../internal/packing-tools/PACKING_TOOLS_UNITS";
import { createPackingToolsArchetype } from "../../../internal/packing-tools/createPackingToolsArchetype";

/**
 * Declares packing tools: a retractable box cutter and a desktop packing-tape
 * dispenser.
 */
export namespace AutoMovieArchetypePackingTools {
  /**
   * Declare one packing tool chosen by `kind`.
   *
   * A box cutter lies along `+Z` on its side, its blade retracting to the nose.
   * A packing-tape dispenser rests on its base with the tape roll turning about
   * `+X` and its tape lead running toward `+Z`.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements.
   * @param seed Compiler seed for any optional measurement.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePackingTools.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePackingTools.Affordance,
    AutoMovieArchetypePackingTools.Dimension
  > {
    return createPackingToolsArchetype(params, seed);
  }

  /** The two packing-tool kinds. */
  export type Kind = "boxCutter" | "packingTapeDispenser";

  /**
   * Places and controls:
   *
   * - `grip`: the box cutter's body, a power grip across its thickness.
   * - `bladeSlider`: the box cutter's slider, moving the blade along `+Z`.
   * - `bladeTip`: the box cutter's cutting tip, facing `+Z` and riding
   *   `bladeSlider`.
   * - `handle`: the tape dispenser's carrying bar, a power grip across its
   *   diameter.
   * - `roller`: the tape roll's axle, a crank turning about `+X`.
   * - `cutterEdge`: the tape dispenser's serrated cutter, facing `+Z`.
   * - `tapeLead`: the exposed tape face, pointing up along `+Y`.
   */
  export type Affordance =
    | "grip"
    | "bladeSlider"
    | "bladeTip"
    | "handle"
    | "roller"
    | "cutterEdge"
    | "tapeLead";

  /** Measurements of the box cutter. */
  export type BoxCutterDimension =
    | "bodyLength"
    | "bodyWidth"
    | "bodyThickness"
    | "bladeLength"
    | "bladeWidth"
    | "bladeThickness"
    | "sliderTravel"
    | "sliderLength"
    | "sliderWidth"
    | "sliderRise"
    | "mass";

  /** Measurements of the packing-tape dispenser. */
  export type PackingTapeDispenserDimension =
    | "length"
    | "width"
    | "height"
    | "baseThickness"
    | "baseGap"
    | "rollDiameter"
    | "rollWidth"
    | "coreDiameter"
    | "handleDiameter"
    | "handClearance"
    | "tapeThickness"
    | "cutterWidth"
    | "cutterDepth"
    | "cutterThickness"
    | "mass";

  /** Every measurement of the packing tools. */
  export type Dimension = BoxCutterDimension | PackingTapeDispenserDimension;

  /** Source location, optional scene ID and box-cutter measurements. */
  export interface IBoxCutterParams
    extends Record<BoxCutterDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which packing tool. */
    kind: "boxCutter";

    /** Scene object ID, defaulting to `boxCutter`. */
    id?: string;
  }

  /** Source location, optional scene ID and dispenser measurements. */
  export interface IPackingTapeDispenserParams
    extends Record<PackingTapeDispenserDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which packing tool. */
    kind: "packingTapeDispenser";

    /** Scene object ID, defaulting to `packingTapeDispenser`. */
    id?: string;
  }

  /** Parameters of either packing tool. */
  export type IParams = IBoxCutterParams | IPackingTapeDispenserParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PACKING_TOOLS_UNITS;

  /** No kind has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = PACKING_TOOLS_BANDS;

  /**
   * One authored layout for each kind. No product was measured for either.
   * Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    boxCutter: Readonly<Record<BoxCutterDimension, number>>;
    packingTapeDispenser: Readonly<
      Record<PackingTapeDispenserDimension, number>
    >;
  }> = PACKING_TOOLS_REFERENCE;
}
