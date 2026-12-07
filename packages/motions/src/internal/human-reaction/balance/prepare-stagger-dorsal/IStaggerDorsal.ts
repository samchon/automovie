import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStaggerDorsalFoot } from "../IStaggerDorsalFoot";
import type { PlantFoot } from "./PlantFoot";

export interface IStaggerDorsal {
  place: Readonly<Record<AutoMovieHumanSide, PlantFoot>>;
  read: (
    pressure: IAutoMovieVector3,
    feet: Readonly<Record<AutoMovieHumanSide, IStaggerDorsalFoot>>,
  ) => Partial<Record<AutoMovieHumanSide, number>>;
}
