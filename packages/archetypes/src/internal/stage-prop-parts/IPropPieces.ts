import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IObjectPart } from "../object-parts/IObjectPart";

/** A share of a prop that its families have in common, such as a lock or a hold. */
export interface IPropPieces
  extends Required<Pick<IObjectPart, "pieces" | "moves" | "sites">> {
  /** What ties its moves to each other and to those of the prop that carries it. */
  readonly couplings: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[];
}
