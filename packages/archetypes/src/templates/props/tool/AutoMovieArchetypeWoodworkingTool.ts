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
  export const COLORS: Readonly<Record<Colored, string>> = {
    sheet: "#3b2f2a", block: "#b58b5a", case: "#d7b52c", tape: "#e8c93a", hook: "#b9bec4",
    button: "#2f3338", handle: "#8a5a32", ferrule: "#b9bec4", blade: "#c4c9ce",
  };

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    blockLength: "m", blockWidth: "m", blockHeight: "m", topInset: "m", cornerCut: "m",
    sheetThickness: "m", sheetRise: "m", caseLength: "m", caseWidth: "m", caseHeight: "m",
    caseWall: "m", cornerLength: "m", cornerHeight: "m", leafLength: "m", travel: "m",
    bladeWidth: "m", bladeThickness: "m", bladeCurve: "m", hookDrop: "m", hookThickness: "m",
    lockPlace: "m", lockLength: "m", buttonRise: "m", lockTravel: "m", handleLength: "m",
    handleDiameter: "m", buttDiameter: "m", waistDiameter: "m", ferruleLength: "m",
    ferruleDiameter: "m", neckDiameter: "m", neckLength: "m", shoulderLength: "m",
    bladeLength: "m", bevelLength: "m", leaves: "", mass: "kg",
  };

  /** No kind has a sourced range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = { sandingBlock: {}, measuringTape: {}, chisel: {} };

  /** The builds of tools that have one. */
  export const BUILDS = { measuringTape: { back: [], button: { slot: 1, width: 0.4, topWidth: 0.5, topLength: 0.8, edge: 0.1 } }, chisel: { butt: 0.1, waist: 0.4 } } as const;

  /** One layout for each kind. */
  export const REFERENCE = {
    sandingBlock: { blockLength: 0.14, blockWidth: 0.06, blockHeight: 0.035, topInset: 0.0054, cornerCut: 0.0084, sheetThickness: 0.001, sheetRise: 0.0158, mass: 0.16 },
    measuringTape: { leaves: 10, caseLength: 0.075, caseWidth: 0.036, caseHeight: 0.07, caseWall: 0.003, cornerLength: 0.0045, cornerHeight: 0.0084, leafLength: 0.06, travel: 0.5, bladeWidth: 0.025, bladeThickness: 0.0002, bladeCurve: 0.002, hookDrop: 0.012, hookThickness: 0.0008, lockPlace: 0.054, lockLength: 0.022, buttonRise: 0.006, lockTravel: 0.003, mass: 0.25 },
    chisel: { handleLength: 0.13, handleDiameter: 0.032, buttDiameter: 0.024, waistDiameter: 0.03, ferruleLength: 0.018, ferruleDiameter: 0.034, neckDiameter: 0.02, neckLength: 0.035, shoulderLength: 0.016, bladeLength: 0.1, bevelLength: 0.012, bladeWidth: 0.022, bladeThickness: 0.005, mass: 0.28 },
  } as const;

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWoodworkingToolPart(params, REFERENCE, COLORS, UNITS);
  }
}
