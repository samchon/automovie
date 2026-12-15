import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";

export interface IPhysicalBodyPoint {
  bone: string;
  point: ReturnType<typeof AutoMovieCorePhysics.preparePhysicalSupportPoint>;
}
