import { BROOM_REFERENCE } from "../../../internal/templates/broom/BROOM_REFERENCE";
import { BROOM_COLORS } from "../../../internal/templates/broom/BROOM_COLORS";
import { BROOM_UNITS } from "../../../internal/templates/broom/BROOM_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";

import { declareBroomPart } from "../../../internal/templates/broom/declareBroomPart";

/** Declares a broom for two hands. */
export namespace AutoMovieArchetypeBroom {
  /** The affordance ids. */
  export type Affordance = "face" | "grip" | "upperGrip" | "lowerGrip" | "lean";

  /** The author's measurements, `mass` in kilograms and the rest in metres. */
  export type Dimension =
    | "width" | "length" | "mass" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight"
    | "headHeight" | "headDepth" | "bristle" | "tuft" | "tuftPitch";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BROOM_UNITS;

  /** The parts that have a color of their own. */
  export type Colored = "head" | "bristles" | "shaft";

  /** The authored colors of a broom whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BROOM_COLORS;

  /** Reference specimen measurements in metres and kilograms. */
  export const REFERENCE: Readonly<Record<"width" | "length" | "shaftDiameter" | "upperGripHeight" | "lowerGripHeight" | "mass", number>> = BROOM_REFERENCE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, shaft and mass of a broom. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "tuft" | "tuftPitch">, PartMeasure>>> {
    readonly lean?: PartMeasure;
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly kg?: number;
  }

  /**
   * Declare a broom standing on its bristles with the shaft up `+Y`.
   *
   * @param params What differs from the reference broom.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBroomPart(params);
  }
}
