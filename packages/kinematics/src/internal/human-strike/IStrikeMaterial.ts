import type { AutoMovieHumanoidBone, IAutoMovieRigidTransform } from "@automovie/interface";

export interface IStrikeMaterial {
  /** The bone that carries the striking part. */
  readonly bone: AutoMovieHumanoidBone;
  /** The striking part in the bone. */
  readonly frame: IAutoMovieRigidTransform;
  readonly alignment: "shaft" | "edge" | "frame" | "contact" | "axis";
}
