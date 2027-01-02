import { PACKING_TOOLS_REFERENCE } from "../../../internal/templates/packingTools/PACKING_TOOLS_REFERENCE";
import { PACKING_TOOLS_COLORS } from "../../../internal/templates/packingTools/PACKING_TOOLS_COLORS";
import { PACKING_TOOLS_UNITS } from "../../../internal/templates/packingTools/PACKING_TOOLS_UNITS";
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
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = PACKING_TOOLS_UNITS;

  /** No size has a measured range. */
  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = { boxCutter: {}, packingTapeDispenser: {} };

  /** One layout of each kind. */
  export const REFERENCE = PACKING_TOOLS_REFERENCE;

  /** The colors of each kind. */
  export const COLORS = PACKING_TOOLS_COLORS;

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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePackingToolPart(params);
  }
}
