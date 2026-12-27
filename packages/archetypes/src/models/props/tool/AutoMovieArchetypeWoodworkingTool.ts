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
import { declareWoodworkingToolPart } from "../../../internal/tool-parts/declareWoodworkingToolPart";
import { WOODWORKING_TOOLS_BANDS } from "../../../internal/woodworking-tools/WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_BUILDS } from "../../../internal/woodworking-tools/WOODWORKING_TOOLS_BUILDS";
import { WOODWORKING_TOOLS_COLORS } from "../../../internal/woodworking-tools/WOODWORKING_TOOLS_COLORS";
import { WOODWORKING_TOOLS_REFERENCE } from "../../../internal/woodworking-tools/WOODWORKING_TOOLS_REFERENCE";
import { WOODWORKING_TOOLS_UNITS } from "../../../internal/woodworking-tools/WOODWORKING_TOOLS_UNITS";
import { WOODWORKING_TOOL_DRESS } from "../../../internal/woodworking-tools/WOODWORKING_TOOL_DRESS";
import { createWoodworkingToolArchetype } from "../../../internal/woodworking-tools/createWoodworkingToolArchetype";
import { detailWoodworkingTool } from "../../../internal/woodworking-tools/detailWoodworkingTool";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares woodworking tools: a sanding block, a retractable measuring tape
 * and a wood chisel.
 */
export namespace AutoMovieArchetypeWoodworkingTool {
  /**
   * Declare one woodworking tool chosen by `kind`.
   *
   * A sanding block rests on its separate abrasive sheet with its grit face
   * down. A measuring tape stands on its narrow side with its mouth toward
   * `+Z`; its curved blade is wound in at rest and is drawn as `leaves` that
   * slide out of the case together, so it is whole at every length up to
   * `travel`. A chisel stands along `+Y` from its strike butt: handle, ferrule,
   * neck and a flat blade with a one-sided bevel.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeWoodworkingTool.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWoodworkingTool.Affordance,
    AutoMovieArchetypeWoodworkingTool.Dimension
  > {
    const model = createWoodworkingToolArchetype(params, seed);
    return dressModel(model, detail, WOODWORKING_TOOL_DRESS, () =>
      detailWoodworkingTool(params),
    );
  }

  /** The three woodworking-tool kinds. */
  export type Kind = "sandingBlock" | "measuringTape" | "chisel";

  /**
   * Places and controls:
   *
   * - `grip`: the sanding block's top, held in a power grip.
   * - `gritFace`: the abrasive sheet's bottom face, facing `-Y`.
   * - `caseGrip`: the measuring tape case's `+X` side, where the palm of a power
   *   grip lies.
   * - `bladeExtension`: draws the hook and the measuring tape's blade out along
   *   `+Z`.
   * - `leaf0` and on: the blade's leaves, counted from the case, which follow
   *   `bladeExtension`; the last one is carried by it.
   * - `bladeLock`: the button on the case top, pressed along `-Y`. While it is
   *   down the blade stays at its length.
   * - `bladeLockPush`: the button's top, which the thumb presses, moving with it.
   * - `hookTip`: the measuring tape hook's inner face at its tip, facing `-Z`.
   * - `grip`: the chisel's turned handle, a power grip across its diameter.
   * - `strikeButt`: the chisel handle's butt face, facing `-Y`.
   * - `bladeEdge`: the chisel cutting edge, facing `+Y` along `+X`.
   */
  export type Affordance =
    | "grip"
    | "gritFace"
    | "caseGrip"
    | "bladeExtension"
    | `leaf${number}`
    | "bladeLock"
    | "bladeLockPush"
    | "hookTip"
    | "strikeButt"
    | "bladeEdge";

  /** Measurements of the sanding block. */
  export type SandingBlockDimension =
    | "blockLength"
    | "blockWidth"
    | "blockHeight"
    | "topInset"
    | "cornerCut"
    | "sheetThickness"
    | "sheetRise"
    | "mass";

  /** Measurements of the measuring tape. */
  export type MeasuringTapeDimension =
    | "caseLength"
    | "caseWidth"
    | "caseHeight"
    | "caseWall"
    | "cornerLength"
    | "cornerHeight"
    | "leafLength"
    | "travel"
    | "bladeWidth"
    | "bladeThickness"
    | "bladeCurve"
    | "hookDrop"
    | "hookThickness"
    | "lockPlace"
    | "lockLength"
    | "buttonRise"
    | "lockTravel"
    | "mass";

  /** Measurements of the chisel. */
  export type ChiselDimension =
    | "handleLength"
    | "handleDiameter"
    | "buttDiameter"
    | "waistDiameter"
    | "ferruleLength"
    | "ferruleDiameter"
    | "neckDiameter"
    | "neckLength"
    | "shoulderLength"
    | "bladeLength"
    | "bevelLength"
    | "bladeWidth"
    | "bladeThickness"
    | "mass";

  /** Every measurement of the woodworking tools. */
  export type Dimension =
    | SandingBlockDimension
    | MeasuringTapeDimension
    | ChiselDimension;

  /** What of the tools has a colour of its own. */
  export type Colored = keyof typeof WOODWORKING_TOOLS_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = WOODWORKING_TOOLS_COLORS;

  /** How a measuring tape is made. */
  export interface ITapeBuild {
    /** The round back of its case, from the flat bottom to the flat top. */
    back: readonly ICaseCorner[];

    /** Its lock button. */
    button: ILockButton;
  }

  /** A corner of the case's side view. */
  export interface ICaseCorner {
    /** Its place from the back, of the case's length. */
    along: number;

    /** Its height, of the case's. */
    up: number;
  }

  /** A lock button in its slot. */
  export interface ILockButton {
    /** Length of the slot, of the button's. */
    slot: number;

    /** Width of the button, of the case's inside. */
    width: number;

    /** Width of its top, of its own. */
    topWidth: number;

    /** Length of its top, of its own. */
    topLength: number;

    /** Its cut corners, of its length. */
    edge: number;
  }

  /** The turned handle of a chisel, in lengths of the handle from the butt. */
  export interface IChiselBuild {
    /** Where it has its whole width. */
    butt: number;

    /** Where its waist lies. */
    waist: number;
  }

  /** The build of each kind that has one. */
  export interface IBuilds {
    /** A measuring tape. */
    measuringTape: ITapeBuild;

    /** A chisel. */
    chisel: IChiselBuild;
  }

  /** The builds of tools whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = WOODWORKING_TOOLS_BUILDS;

  /** Source location, optional scene ID and sanding-block measurements. */
  export interface ISandingBlockParams extends Record<
    SandingBlockDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which woodworking tool. */
    kind: "sandingBlock";

    /** Scene object ID, defaulting to `sandingBlock`. */
    id?: string;
  }

  /** Source location, optional scene ID and measuring-tape measurements. */
  export interface IMeasuringTapeParams extends Record<
    MeasuringTapeDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which woodworking tool. */
    kind: "measuringTape";

    /** What the tape is made to, over {@link BUILDS}. */
    build?: Partial<ITapeBuild>;

    /** How many leaves the blade is drawn as. */
    leaves: number;

    /** Scene object ID, defaulting to `measuringTape`. */
    id?: string;
  }

  /** Source location, optional scene ID and chisel measurements. */
  export interface IChiselParams extends Record<ChiselDimension, number> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which woodworking tool. */
    kind: "chisel";

    /** What the chisel is made to, over {@link BUILDS}. */
    build?: Partial<IChiselBuild>;

    /** Scene object ID, defaulting to `chisel`. */
    id?: string;
  }

  /** Parameters of any woodworking tool. */
  export type IParams = AutoMovieArchetypeDetail.IOptions &
    (ISandingBlockParams | IMeasuringTapeParams | IChiselParams);

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WOODWORKING_TOOLS_UNITS;

  /** No kind has a sourced range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = WOODWORKING_TOOLS_BANDS;

  /**
   * One layout for each kind. Its sizes are estimates that an author can state
   * over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    sandingBlock: Readonly<Record<SandingBlockDimension, number>>;
    measuringTape: Readonly<Record<MeasuringTapeDimension, number>> &
      Readonly<{ leaves: number }>;
    chisel: Readonly<Record<ChiselDimension, number>>;
  }> = WOODWORKING_TOOLS_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      sandingBlock: true,
      measuringTape: true,
      chisel: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What the part of every kind takes. */
  interface ISharedPartParams {
    /**
     * Mass of the whole tool, kilograms. When absent, one at the sizes of {@link REFERENCE}
     * has the mass there and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /** Sizes and mass of a sanding block. Absent sizes are those of {@link REFERENCE}. */
  export interface ISandingBlockPartParams
    extends
      ISharedPartParams,
      Readonly<
        Partial<Record<Exclude<SandingBlockDimension, "mass" | "cornerCut">, PartMeasure>>
      > {
    /** Selects the sanding block. */
    readonly kind: "sandingBlock";
  }

  /** Sizes, leaves and mass of a measuring tape. Absent sizes are those of {@link REFERENCE}. */
  export interface IMeasuringTapePartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<MeasuringTapeDimension, "mass">, PartMeasure>>> {
    /** Selects the measuring tape. */
    readonly kind: "measuringTape";

    /** How many leaves the blade is drawn as; that of {@link REFERENCE} when absent. */
    readonly leaves?: number;
  }

  /** Sizes, handle and mass of a chisel. Absent sizes are those of {@link REFERENCE}. */
  export interface IChiselPartParams
    extends
      ISharedPartParams,
      Readonly<Partial<Record<Exclude<ChiselDimension, "mass">, PartMeasure>>> {
    /** Selects the chisel, as an absent kind does. */
    readonly kind?: "chisel";

    /**
     * A handle in place of its own. Its port `base` meets the ferrule with `+Y` down to the
     * butt, and it has the sites `grip` and `strikeButt`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
  }

  /** Kind, sizes and mass of a woodworking tool. */
  export type IPartParams =
    | ISandingBlockPartParams
    | IMeasuringTapePartParams
    | IChiselPartParams;

  /**
   * Declare a woodworking tool of a kind, laid out as {@link create} lays it out.
   *
   * Its port `base` is at the origin. A sanding block has the sites `grip` and `gritFace`; a
   * chisel has `grip`, `strikeButt` and `bladeEdge`; a measuring tape has `caseGrip`,
   * `bladeLockPush` and `hookTip` and the controls `bladeExtension` and `bladeLock`.
   * {@link Affordance} describes them.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWoodworkingToolPart(params, REFERENCE, BUILDS);
  }
}
