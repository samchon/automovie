import type { IAutoMovieVector3 as Vector } from "@automovie/interface";


export interface IFlockObstacle {
  readonly centre: (t: number) => Vector;
  readonly reach: number;
}
