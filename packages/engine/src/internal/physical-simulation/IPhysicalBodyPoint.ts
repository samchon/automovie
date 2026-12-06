import type { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

export interface IPhysicalBodyPoint {
  bone: string;
  point: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalSupportPoint>;
}
