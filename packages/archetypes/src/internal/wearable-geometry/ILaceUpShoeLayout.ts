import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLaceUpShoe as Shoe } from "../../props/equipment/AutoMovieArchetypeLaceUpShoe";

/** Admitted footprint and rear eyelet locations shared by the lace and ring material. */
export interface ILaceUpShoeLayout {
  draw: AutoMovieArchetypeDrawSession<Shoe.Dimension>;
  xScale: number;
  zScale: number;
  y: number;
  metal: number;
  eyelets: Record<Shoe.Affordance, IAutoMovieVector3>;
}
