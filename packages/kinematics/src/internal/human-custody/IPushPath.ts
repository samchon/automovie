import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export interface IPushPath {
  start: number;
  end: number;
  release: number;
  at(time: number): Frame;
}
