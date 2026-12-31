import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareSquashCourtPart } from "../../internal/templates/squash-court/declareSquashCourtPart";

/** A squash court with its four walls, tin and lines. */
export namespace AutoMovieArchetypeSquashCourt {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free sizes of the court, metres. */
  export type Shape =
    | "length" | "width" | "front" | "back" | "tin" | "tinDepth" | "short" | "thickness";

  /** The court's colored parts. */
  export type Colored = "tin" | "walls";

  /** The dimensions the author may state. */
  export type Dimension = Shape | "mass";

  /** Each squash court dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", front: "m", back: "m", tin: "m", tinDepth: "m",
    short: "m", thickness: "m", mass: "kg",
  };

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 9.75, width: 6.4, front: 4.57, back: 2.13, tin: 0.48,
    tinDepth: 0.02, short: 5.44, thickness: 0.1, mass: 20000,
  } as const;

  /** Default colors by part. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    tin: "#c0392b",
    walls: "#f4f4f0",
  };

  /** A squash court enclosure as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Shape, "mass">, Measure>>> {
    readonly massKg?: Measure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a squash court enclosure as one part centred on the floor at the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSquashCourtPart(params);
  }
}
