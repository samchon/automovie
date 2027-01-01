import { PARACHUTE_CANOPY_REFERENCE } from "../../internal/templates/props-equipment/production-gear/PARACHUTE_CANOPY_REFERENCE";
import { PARACHUTE_CANOPY_COLORS } from "../../internal/templates/props-equipment/production-gear/PARACHUTE_CANOPY_COLORS";
import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareParachuteCanopyPart } from "../../internal/templates/props-equipment/production-gear/declareParachuteCanopyPart";

/** An open round parachute canopy on eight lines, with a harness and two risers. */
export namespace AutoMovieArchetypeParachuteCanopy {
  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Dimensions of the canopy in metres and kilograms. */
  export type Dimension =
    | "radius"
    | "height"
    | "thickness"
    | "lineRadius"
    | "mass";

  /** The canvas, line colors and risers of the canopy. */
  type Colored = "canopy" | "line" | "riser";

  /** Default colors of the canopy parts. */
  export const COLORS: Readonly<Record<Colored, string>> = PARACHUTE_CANOPY_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    radius: "m",
    height: "m",
    thickness: "m",
    lineRadius: "m",
    mass: "kg",
  };

  /** Reference sizes of one open canopy, metres and kilograms. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = PARACHUTE_CANOPY_REFERENCE;

  /** What differs from the reference canopy. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, PartMeasure>>> {
    /** What differs from {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare an open canopy part with a harness, eight lines and two risers. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareParachuteCanopyPart(params);
  }
}
