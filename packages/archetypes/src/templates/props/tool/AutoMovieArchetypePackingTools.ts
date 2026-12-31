import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declarePackingToolPart } from "../../../internal/templates/packingTools/declarePackingToolPart";

/** Declares packing tools: a retractable box cutter and a packing-tape dispenser. */
export namespace AutoMovieArchetypePackingTools {
  /** The two packing-tool kinds. */
  export type Kind = "boxCutter" | "packingTapeDispenser";

  /** The affordance ids. */
  export type Affordance = "grip" | "bladeSlider" | "bladeSliderPush" | "tip" | "roller" | "tapeRoll" | "cutterEdge" | "tapeLead";

  /** Every measurement. */
  export type Dimension =
    | "bodyLength" | "bodyWidth" | "bodyThickness" | "bladeLength" | "bladeWidth" | "bladeThickness"
    | "sliderTravel" | "sliderLength" | "sliderWidth" | "sliderRise"
    | "handleLength" | "handleWidth" | "handleDepth" | "frameThickness" | "rollDiameter" | "rollWidth"
    | "coreDiameter" | "rollerDiameter" | "rollerDrop" | "leadLength" | "tapeThickness"
    | "cutterDepth" | "cutterThickness" | "cornerCut" | "channelHeight" | "slitWidth" | "axleDiameter" | "pinDiameter" | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    bodyLength: "m", bodyWidth: "m", bodyThickness: "m", bladeLength: "m", bladeWidth: "m",
    bladeThickness: "m", sliderTravel: "m", sliderLength: "m", sliderWidth: "m", sliderRise: "m",
    handleLength: "m", handleWidth: "m", handleDepth: "m", frameThickness: "m", rollDiameter: "m",
    rollWidth: "m", coreDiameter: "m", rollerDiameter: "m", rollerDrop: "m", leadLength: "m",
    tapeThickness: "m", cutterDepth: "m", cutterThickness: "m", cornerCut: "m", channelHeight: "m",
    slitWidth: "m", axleDiameter: "m", pinDiameter: "m", mass: "kg",
  };

  /** No size has a measured range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = { boxCutter: {}, packingTapeDispenser: {} };

  /** One layout of each kind. */
  export const REFERENCE = {
    boxCutter: { bodyLength: 0.16, bodyWidth: 0.036, bodyThickness: 0.018, bladeLength: 0.1, bladeWidth: 0.018, bladeThickness: 0.0005, sliderTravel: 0.045, sliderLength: 0.026, sliderWidth: 0.014, sliderRise: 0.006, mass: 0.09 },
    packingTapeDispenser: { handleLength: 0.11, handleWidth: 0.03, handleDepth: 0.036, frameThickness: 0.004, rollDiameter: 0.11, rollWidth: 0.048, coreDiameter: 0.076, rollerDiameter: 0.02, rollerDrop: 0.035, leadLength: 0.022, tapeThickness: 0.0002, cutterDepth: 0.012, cutterThickness: 0.0008, mass: 0.55 },
  } as const;

  /** The colors of each kind. */
  export const COLORS = {
    boxCutter: { body: "#e0662a", blade: "#c8ccd2", slider: "#24272b" },
    packingTapeDispenser: { handle: "#26292d", frame: "#b3261e", steel: "#aeb4bb", roll: "#c9a25e", tape: "#d8b877", roller: "#3a3d41" },
  } as const;

  /** The names a caller may choose from. */
  export const CHOICES = { kind: ["boxCutter", "packingTapeDispenser"] as Kind[] } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of a packing tool. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly kg?: number;
    readonly teeth?: number;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<string, string>>>;
    readonly build?: Readonly<Record<string, unknown>>;
    readonly [key: string]: unknown;
  }

  /** The documented colors and dimensions of the two kinds. */
  export type IColors = typeof COLORS;

  /**
   * Declare a packing tool of a kind.
   *
   * @param params What differs from the reference tool of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePackingToolPart(params, REFERENCE, COLORS, UNITS);
  }
}
