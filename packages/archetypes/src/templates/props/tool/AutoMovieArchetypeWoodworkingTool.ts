import { WOODWORKING_TOOL_REFERENCE } from "../../../internal/templates/woodworkingTool/WOODWORKING_TOOL_REFERENCE";
import { WOODWORKING_TOOL_COLORS } from "../../../internal/templates/woodworkingTool/WOODWORKING_TOOL_COLORS";
import { WOODWORKING_TOOL_UNITS } from "../../../internal/templates/woodworkingTool/WOODWORKING_TOOL_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareWoodworkingToolPart } from "../../../internal/templates/woodworkingTool/declareWoodworkingToolPart";

/** Declares a sanding block, a retractable measuring tape and a wood chisel. */
export namespace AutoMovieArchetypeWoodworkingTool {
  /** The three woodworking-tool kinds. */
  export type Kind = "sandingBlock" | "measuringTape" | "chisel";

  /** The affordance ids. */
  export type Affordance = "grip" | "gritFace" | "caseGrip" | "bladeExtension" | `leaf${number}` | "bladeLock" | "bladeLockPush" | "hookTip" | "strikeButt" | "bladeEdge";

  /** Every measurement. */
  export type Dimension =
    | "blockLength" | "blockWidth" | "blockHeight" | "topInset" | "cornerCut" | "sheetThickness" | "sheetRise"
    | "caseLength" | "caseWidth" | "caseHeight" | "caseWall" | "cornerLength" | "cornerHeight" | "leafLength"
    | "travel" | "bladeWidth" | "bladeThickness" | "bladeCurve" | "hookDrop" | "hookThickness" | "lockPlace"
    | "lockLength" | "buttonRise" | "lockTravel" | "handleLength" | "handleDiameter" | "buttDiameter"
    | "waistDiameter" | "ferruleLength" | "ferruleDiameter" | "neckDiameter" | "neckLength" | "shoulderLength"
    | "bladeLength" | "bevelLength" | "leaves" | "mass";

  /** What of the tools has a colour of its own. */
  export type Colored = "sheet" | "block" | "case" | "tape" | "hook" | "button" | "handle" | "ferrule" | "blade";

  /** The authored colors of the woodworking tools. */
  export const COLORS: Readonly<Record<Colored, string>> = WOODWORKING_TOOL_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = WOODWORKING_TOOL_UNITS;

  /** No kind has a sourced range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = { sandingBlock: {}, measuringTape: {}, chisel: {} };

  /** The builds of tools that have one. */
  export const BUILDS = { measuringTape: { back: [], button: { slot: 1, width: 0.4, topWidth: 0.5, topLength: 0.8, edge: 0.1 } }, chisel: { butt: 0.1, waist: 0.4 } } as const;

  /** One layout for each kind. */
  export const REFERENCE = WOODWORKING_TOOL_REFERENCE;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: ["sandingBlock", "measuringTape", "chisel"] as Kind[] } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Optional build profile overrides for tools that have one. */
  export interface IBuild {
    readonly back?: readonly unknown[];
    readonly button?: Readonly<Partial<{
      readonly slot: number;
      readonly width: number;
      readonly topWidth: number;
      readonly topLength: number;
      readonly edge: number;
    }>>;
    readonly butt?: number;
    readonly waist?: number;
  }

  /** Kind, sizes and mass of a woodworking tool. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "leaves">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly kg?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly build?: IBuild;
    readonly leaves?: number;
  }

  /**
   * Declare a woodworking tool of a kind.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWoodworkingToolPart(params);
  }
}
