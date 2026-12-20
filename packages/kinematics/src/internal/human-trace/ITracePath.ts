import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ITracePath {
  readonly start: number;
  readonly end: number;
  readonly touch?: readonly [start: number, end: number];
  at(second: number): IAutoMovieVector3;
}
