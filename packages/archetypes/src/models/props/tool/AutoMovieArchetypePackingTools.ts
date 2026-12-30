import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BOX_CUTTER_BUILD } from "../../../internal/packing-tools/BOX_CUTTER_BUILD";
import { PACKING_TOOLS_BANDS } from "../../../internal/packing-tools/PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_COLORS } from "../../../internal/packing-tools/PACKING_TOOLS_COLORS";
import { PACKING_TOOLS_REFERENCE } from "../../../internal/packing-tools/PACKING_TOOLS_REFERENCE";
import { PACKING_TOOLS_UNITS } from "../../../internal/packing-tools/PACKING_TOOLS_UNITS";
import { PACKING_TOOL_DRESS } from "../../../internal/packing-tools/PACKING_TOOL_DRESS";
import { TAPE_DISPENSER_BUILD } from "../../../internal/packing-tools/TAPE_DISPENSER_BUILD";
import { createPackingToolsArchetype } from "../../../internal/packing-tools/createPackingToolsArchetype";
import { detailPackingTool } from "../../../internal/packing-tools/detailPackingTool";
import { declarePackingToolPart } from "../../../internal/tool-parts/declarePackingToolPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares packing tools: a retractable box cutter and a hand-held packing-tape
 * dispenser.
 */
export namespace AutoMovieArchetypePackingTools {
  /**
   * Declare one packing tool chosen by `kind`.
   *
   * A box cutter lies along `+Z` with its slider on top, its blade retracted to
   * the nose. A packing-tape dispenser stands on its pistol handle with its
   * front to `+Z`: the tape runs from the roll down under a rubber roller, which
   * presses it on the box, and up to the cutter, where its free end waits. The
   * channel `unwound` is the share of its tape that has been drawn off, and the roll
   * gets thinner by it. The cutter's blade is one piece.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypePackingTools.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePackingTools.Affordance,
    AutoMovieArchetypePackingTools.Dimension
  > {
    const model = createPackingToolsArchetype(params, seed);
    return dressModel(model, detail, PACKING_TOOL_DRESS, () =>
      detailPackingTool(params),
    );
  }

  /** The two packing-tool kinds. */
  export type Kind = "boxCutter" | "packingTapeDispenser";

  /**
   * Places and controls:
   *
   * - `grip`: the box cutter's body, a power grip across its thickness.
   * - `bladeSlider`: the box cutter's slider, moving the blade along `+Z`.
   * - `bladeSliderPush`: the hollow on top of the slider where the thumb pushes,
   *   facing `+Y` and riding `bladeSlider`.
   * - `tip`: the box cutter's cutting tip, facing `+Z` and riding
   *   `bladeSlider`.
   * - `grip`: the tape dispenser's pistol handle, a power grip along `+Y` with
   *   the palm behind it.
   * - `roller`: the rubber roller that presses the tape on, a crank about `+X`.
   *   A negative turn feeds tape.
   * - `tapeRoll`: the tape's roll, which the roller turns the other way as the
   *   tape passes both.
   * - `cutterEdge`: the tape dispenser's toothed cutter, facing `+Z`.
   * - `tapeLead`: the adhesive face of the tape's free end, facing `+Z`.
   */
  export type Affordance =
    | "grip"
    | "bladeSlider"
    | "bladeSliderPush"
    | "tip"
    | "roller"
    | "tapeRoll"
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

  /**
   * What an author may state of the box cutter, in metres: `cornerCut`, how far
   * the body's long edges are cut off (0.24 of `bodyThickness`), `channelHeight`,
   * the room of the blade across its thickness (three times
   * `bladeThickness`), and `slitWidth`, the slit under the slider (0.4 of
   * `sliderWidth`).
   */
  export type BoxCutterOpenDimension =
    | "cornerCut"
    | "channelHeight"
    | "slitWidth";
  /**
   * Measurements of the packing-tape dispenser. `rollerDrop` is how far the
   * roller's axis lies below the roll's, and `leadLength` how far the tape's free
   * end rises above the roller's axis.
   */
  export type PackingTapeDispenserDimension =
    | "handleLength"
    | "handleWidth"
    | "handleDepth"
    | "frameThickness"
    | "rollDiameter"
    | "rollWidth"
    | "coreDiameter"
    | "rollerDiameter"
    | "rollerDrop"
    | "leadLength"
    | "tapeThickness"
    | "cutterDepth"
    | "cutterThickness"
    | "mass";

  /**
   * What an author may state of the dispenser, in metres: `axleDiameter`, the
   * hub's axle (0.16 of `coreDiameter`), and `pinDiameter`, the roller's pin (a
   * quarter of `rollerDiameter`).
   */
  export type PackingTapeDispenserOpenDimension =
    | "axleDiameter"
    | "pinDiameter";
  /** Every measurement of the packing tools. */
  export type Dimension =
    | BoxCutterDimension
    | BoxCutterOpenDimension
    | PackingTapeDispenserDimension
    | PackingTapeDispenserOpenDimension;

  /** Source location, optional scene ID and box-cutter measurements. */
  export interface IBoxCutterParams
    extends
      Record<BoxCutterDimension, number>,
      Partial<Record<BoxCutterOpenDimension, number>> {
    /** How it is made, over {@link CUTTER_BUILD}. */
    build?: Partial<IBoxCutterBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BoxCutterColored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which packing tool. */
    kind: "boxCutter";

    /** Scene object ID, defaulting to `boxCutter`. */
    id?: string;
  }

  /** Source location, optional scene ID and dispenser measurements. */
  export interface IPackingTapeDispenserParams
    extends
      Record<PackingTapeDispenserDimension, number>,
      Partial<Record<PackingTapeDispenserOpenDimension, number>> {
    /** How it is made, over {@link DISPENSER_BUILD}. */
    build?: Partial<ITapeDispenserBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<DispenserColored, string>>>;

    /**
     * Points of the cutter across the tape.
     *
     * @default 12
     */
    teeth?: number;
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which packing tool. */
    kind: "packingTapeDispenser";

    /** Scene object ID, defaulting to `packingTapeDispenser`. */
    id?: string;
  }

  /** Parameters of either packing tool. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IBoxCutterParams | IPackingTapeDispenserParams);

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PACKING_TOOLS_UNITS;

  /** No size has a measured range; every one is an estimate that an author can state over. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = PACKING_TOOLS_BANDS;

  /**
   * One layout of each kind. Its sizes are estimates. Pass it, or your own
   * values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    boxCutter: Readonly<Record<BoxCutterDimension, number>>;
    packingTapeDispenser: Readonly<
      Record<PackingTapeDispenserDimension, number>
    >;
  }> = PACKING_TOOLS_REFERENCE;

  /** How a box cutter is made. A share is of the size that its text names. */
  export interface IBoxCutterBuild {
    /** How many times denser the steel blade is than the plastic body. */
    density: number;

    /** How far the blade's cutting edge leans over its width, of that width. */
    slant: number;

    /** Width of the stem, of the slit's. */
    stemWide: number;

    /** Length of the stem, of the slider's. */
    stemLong: number;

    /** Between the tops of the slider's two ridges, of its length. */
    ridge: number;

    /** The hollow between them, where the thumb lies. */
    hollow: IBoxCutterHollow;
  }

  /** The hollow between them, where the thumb lies. */
  export interface IBoxCutterHollow {
    /** Its length, of the slider's. */
    long: number;

    /** Its height, of the slider's. */
    up: number;
  }

  /** The making of a box cutter whose author states none. The sizes are estimates that an author can state over. */
  export const CUTTER_BUILD: Readonly<IBoxCutterBuild> = BOX_CUTTER_BUILD;

  /** How a tape dispenser is made. */
  export interface ITapeDispenserBuild {
    /** Depth of the bar that holds the cutter, of the cutter's. */
    bar: number;

    /** Height of the cutter's points, of its depth. */
    tooth: number;

    /** How far below the roller's axis the plate holds its pin, of its radius. */
    gusset: number;

    /** How far the plate reaches past the roller's axis, of the roller's radius. */
    nose: number;

    /** Height of the saddle on the handle, in thicknesses of the frame. */
    saddle: number;

    /** Room between the tape and the plate and the saddle, in thicknesses of the frame. */
    clear: number;

    /**
     * The plate's top over the hub: its width, and its height over the axle's
     * middle, both in radii of the axle.
     */
    shoulder: { width: number; height: number };

    /** The densities, of the plastic frame's. */
    density: IDispenserDensity;
  }

  /** What each matter of a dispenser weighs, of the plastic frame's density. */
  export interface IDispenserDensity {
    /** The wound film. */
    roll: number;

    /** The hub, as hollow as it is. */
    hub: number;

    /** The axle, the pin and the cutter. */
    steel: number;

    /** The roller. */
    rubber: number;
  }

  /** The making of a dispenser whose author states none; all of it is an estimate. */
  export const DISPENSER_BUILD: Readonly<ITapeDispenserBuild> =
    TAPE_DISPENSER_BUILD;

  /**
   * What of a box cutter has a color of its own:
   *
   * - `body`: the body.
   * - `blade`: the blade.
   * - `slider`: the slider and its stem.
   */
  export type BoxCutterColored = "body" | "blade" | "slider";

  /**
   * What of a tape dispenser has a color of its own:
   *
   * - `handle`: the handle and the hub.
   * - `frame`: the frame.
   * - `steel`: the axle, the pin and the cutter.
   * - `roll`: the wound tape.
   * - `tape`: the tape that runs to the cutter.
   * - `roller`: the roller.
   */
  export type DispenserColored =
    | "handle"
    | "frame"
    | "steel"
    | "roll"
    | "tape"
    | "roller";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A box cutter. */
    boxCutter: Readonly<Record<BoxCutterColored, string>>;

    /** A tape dispenser. */
    packingTapeDispenser: Readonly<Record<DispenserColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = PACKING_TOOLS_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      boxCutter: true,
      packingTapeDispenser: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a box cutter. Absent sizes are those of {@link REFERENCE} or estimated shares. */
  export interface IBoxCutterPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<BoxCutterDimension, "mass"> | Exclude<BoxCutterOpenDimension, "cornerCut">,
          PartMeasure
        >
      >
    > {
    /** Selects the box cutter, as an absent kind does. */
    readonly kind?: "boxCutter";

    /**
     * Mass of the whole cutter, kilograms. When absent, the reference one has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** Sizes, handle and mass of a tape dispenser. Absent sizes are those of {@link REFERENCE} or estimated shares. */
  export interface ITapeDispenserPartParams
    extends Readonly<
      Partial<
        Record<
          | Exclude<
              PackingTapeDispenserDimension,
              "mass" | "rollDiameter" | "coreDiameter" | "rollerDiameter"
            >
          | PackingTapeDispenserOpenDimension,
          PartMeasure
        >
      >
    > {
    /** Selects the tape dispenser. */
    readonly kind: "packingTapeDispenser";

    /** Points across the steel cutter, twelve when absent. */
    readonly teeth?: number;

    /** Diameter of the full roll, metres. With the two below it gives how the roll turns. */
    readonly rollDiameter?: PartMeasure;

    /** Diameter of the core that the tape is wound on, metres. */
    readonly coreDiameter?: PartMeasure;

    /** Diameter of the roller, metres. */
    readonly rollerDiameter?: PartMeasure;

    /**
     * A handle in place of its own. Its port `base` meets the frame with `+Y` down from it,
     * and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole dispenser with its tape, kilograms. When absent, the reference one has
     * the mass of {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** Kind, sizes and mass of a packing tool. */
  export type IPartParams = IBoxCutterPartParams | ITapeDispenserPartParams;

  /**
   * Declare a packing tool of a kind, laid out as {@link create} lays it out.
   *
   * Its port `base` is at the origin. A box cutter has the sites `grip`, `bladeSliderPush`
   * and `tip` and the control `bladeSlider`. A dispenser has the sites `grip`, `cutterEdge`
   * and `tapeLead`, the control `roller`, which `tapeRoll` follows, and the control `unwound`,
   * the share of its tape that has been drawn off. {@link Affordance} describes them.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePackingToolPart(params, REFERENCE, {
      cutter: CUTTER_BUILD,
      dispenser: DISPENSER_BUILD,
    });
  }
}
