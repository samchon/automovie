import type { IAutoMovieModelDeclaration, IAutoMovieModelShapeTube } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/** A station of the vessel's outer wall in metres, measured from the floor. */
export interface IDrinkwareStation {
  readonly y: Length;
  readonly outer: Length;

  /** Elliptical interval to the next station, if the wall bows. */
  readonly ellipse?: IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelShapeTube.IEllipse,
    AutoMovieArchetypeDrinkware.Dimension
  >;
}

type Length = IAutoMovieModelDeclaration.IExpression<AutoMovieArchetypeDrinkware.Dimension>;
