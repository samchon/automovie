import type { AutoMovieCorePhysics } from "../../physics/AutoMovieCorePhysics";

export interface IPhysicalBodyPoint {
  bone: string;
  point: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalSupportPoint>;
}
