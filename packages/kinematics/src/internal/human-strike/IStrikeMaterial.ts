import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IStrikeMaterial {
  readonly frame: IAutoMovieRigidTransform;
  readonly alignment: "shaft" | "edge" | "frame" | "contact" | "axis";
}
