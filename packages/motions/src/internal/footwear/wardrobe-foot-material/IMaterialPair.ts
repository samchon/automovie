import { AutoMovieEnginePhysics } from "@automovie/engine";

export interface IMaterialPair {
  a: number;
  b: number;
  tolerance: number;
  parts: string;
  read: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapePairDistance>;
}
