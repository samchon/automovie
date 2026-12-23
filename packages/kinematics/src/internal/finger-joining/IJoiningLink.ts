import type { AutoMovieGeometryRigOperations as Rig } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One segment of a digit: its joint and the capsule of its flesh. */
export interface IJoiningLink {
  readonly bone: AutoMovieHumanoidBone;
  /** The ends of the capsule's core in the bone, and the radius around it. */
  readonly core: readonly [IAutoMovieVector3, IAutoMovieVector3];
  readonly radius: number;
  /** The joint's ranges, zero wide where it does not turn. */
  readonly flexion: IAutoMovieAngleRange;
  readonly abduction: IAutoMovieAngleRange;
  readonly twist: IAutoMovieAngleRange;
  readonly clamp: Rig.IClamp;
}
