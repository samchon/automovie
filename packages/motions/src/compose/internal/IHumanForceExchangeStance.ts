import type {
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A standing body as a pendulum. */
export interface IHumanForceExchangeStance {
  model: IAutoMovieResolveCenterOfMass.IModel;
  frequency: number;
  centre: IAutoMovieVector3;
  base: IAutoMovieVector3[];
  pivot: IAutoMovieVector3;
}
