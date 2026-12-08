import type { IAutoMoviePropBox } from "@automovie/interface";

export interface ITrouserTube {
  min: number;
  max: number;
  radius: number;
  walls: readonly IAutoMoviePropBox[];
  triangles: readonly (readonly number[])[];
}
