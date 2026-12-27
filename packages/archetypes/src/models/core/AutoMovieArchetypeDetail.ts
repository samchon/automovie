import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { selectModelDrawings } from "../../internal/profile-loft/selectModelDrawings";

/** Choose the visible surfaces of any model independently of its physical declaration. */
export namespace AutoMovieArchetypeDetail {
  export type TMode = "low" | "high";

  export interface IOptions {
    /** Omission keeps the original part surfaces. */
    readonly detail?: TMode;
  }

  export interface ISelection<Dimension extends string> extends IOptions {
    /** Complete list of visual replacements for high detail. */
    readonly drawings: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, Dimension>[];
  }

  /** Select the original surfaces or the supplied drawings without changing the input. */
  export function apply<Id extends string, Dimension extends string>(
    model: IAutoMovieModelDeclaration<Id, Dimension>,
    options: ISelection<NoInfer<Dimension>>,
  ): IAutoMovieModelDeclaration<Id, Dimension> {
    return selectModelDrawings(model, options);
  }
}
