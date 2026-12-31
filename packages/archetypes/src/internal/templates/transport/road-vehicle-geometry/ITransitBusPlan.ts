import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus } from "../../../../templates/vehicles/AutoMovieArchetypeTransitBus";

/** The bus's build with the few places that several of its parts share. */
export interface ITransitBusPlan extends AutoMovieArchetypeTransitBus.IBuild {
  /** Half the body's width and half its length. */
  half: IAutoMovieModelDeclaration.IExpression<never>;
  end: IAutoMovieModelDeclaration.IExpression<never>;

  /** Height of the ceiling and of the wheel cutouts' tops over the road. */
  top: IAutoMovieModelDeclaration.IExpression<never>;
  archTop: IAutoMovieModelDeclaration.IExpression<never>;

  /** Station of the rear axle. */
  rear: IAutoMovieModelDeclaration.IExpression<never>;

  /** Half the length of each axle's cutout in the walls. */
  arch: { front: IAutoMovieModelDeclaration.IExpression<never>; rear: IAutoMovieModelDeclaration.IExpression<never> };

  /** The floor's cutout at each axle, in from the body's side. */
  well: { front: IAutoMovieModelDeclaration.IExpression<never>; rear: IAutoMovieModelDeclaration.IExpression<never> };

  /** The looks of the body, of what is dark on it, of its glazing, its seats, the driver's and its poles. */
  body: { color: string };
  dark: { color: string };
  glass: { color: string; density: number };
  cloth: { color: string };
  driver: { color: string };
  poles: { color: string };
}
