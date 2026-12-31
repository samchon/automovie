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
  export const COLORS: Readonly<Record<Colored, string>> = {
    canopy: "#d9603b",
    line: "#e8e4da",
    riser: "#3d3a35",
  };

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    radius: "m",
    height: "m",
    thickness: "m",
    lineRadius: "m",
    mass: "kg",
  };

  /** Reference sizes of one open canopy, metres and kilograms. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    radius: 4.5,
    height: 8,
    thickness: 0.002,
    lineRadius: 0.002,
    mass: 0.75,
  };

  /** What differs from the reference canopy. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, PartMeasure>>> {
    /** What differs from {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare an open canopy part with a harness, eight lines and two risers. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareParachuteCanopyPart(params, REFERENCE, COLORS);
  }
}
