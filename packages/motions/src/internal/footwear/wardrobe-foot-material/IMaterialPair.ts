import { AutoMovieCorePhysics } from "@automovie/core";

export interface IMaterialPair {
  a: number;
  b: number;
  tolerance: number;
  parts: string;
  read: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalShapePairDistance>;
}
