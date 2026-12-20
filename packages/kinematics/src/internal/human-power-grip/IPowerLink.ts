import type { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMoviePhysicalShapeCapsule,
} from "@automovie/interface";

export interface IPowerLink {
  readonly record: IAutoMovieBone;
  readonly capsule: IAutoMoviePhysicalShapeCapsule;
  readonly maximum: number;
  readonly clamp: Rig.IClamp;
}
