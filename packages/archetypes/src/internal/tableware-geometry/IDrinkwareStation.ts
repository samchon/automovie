import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

type Length = IAutoMovieModelDeclaration.IExpression<AutoMovieArchetypeDrinkware.Dimension>;

/** A station of the vessel's outer wall in metres, measured from the floor. */
export interface IDrinkwareStation {
  readonly y: Length;
  readonly outer: Length;
}
