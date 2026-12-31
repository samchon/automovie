import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartCourse,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareStreamPart } from "../../internal/primitives/stream/declareStreamPart";

/** Drawn streams from one outlet or several equal outlets on one course. */
export namespace AutoMovieArchetypeStream {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Material and look without shape, weight or hollow: the stream leaf is drawn only. */
  export type Look = Omit<
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>,
    "shape" | "weight" | "hollow"
  >;

  /** Places of equal outlets; a course that travels, scatters or chains is not accepted. */
  export type Course = Omit<IAutoMoviePartCourse, "travels" | "scatter" | "chain">;

  /** One outlet's flow, its speed and fall, its look and the places of all outlets. */
  export interface IInput {
    /** Cubic metres each second of one outlet. */
    readonly flow: Measure;
    /** Speed at which the stream leaves, metres each second. */
    readonly speed: Measure;
    /** Distance the stream falls, metres. */
    readonly falls: Measure;
    readonly look: Look;
    /** Places of the outlets; absent, one outlet at the port `base`. */
    readonly course?: Course;
  }

  /** State one stream or a course of equal streams, all opened by the control `pouring`. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareStreamPart(input);
  }
}
