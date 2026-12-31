import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareSquashCourtPart } from "../../internal/templates/squash-court/declareSquashCourtPart";

/** A squash court with its four walls, tin and lines. */
export namespace AutoMovieArchetypeSquashCourt {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The free sizes of the court, metres. */
  export type Shape =
    | "length"
    | "width"
    | "front"
    | "back"
    | "tin"
    | "tinDepth"
    | "short"
    | "thickness";

  /** The court's colored parts. */
  export type Colored = "tin" | "walls";

  /** The dimensions the author may state. */
  export type Dimension = Shape | "mass";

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
