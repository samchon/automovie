import type { IAutoMovieSolidSurface, IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanCageVertex } from "./IHumanCageVertex";

export interface IHumanCageSurface {
  readonly part: IAutoMovieViewPart;
  readonly surface: IAutoMovieSolidSurface;
  readonly start: number;
  readonly end: number;
  site(name: string): number;
  at(station: number, phase: number): IHumanCageVertex;
}
