import type { IAutoMoviePartFrame } from "./IAutoMoviePartFrame";

/** World-space rigid pose and spatial velocities of a staged body at one instant. */
export interface IAutoMoviePartWorld {
  /** Body-to-world rigid frame in metres and right-handed unit quaternion. */
  readonly frame: IAutoMoviePartFrame;

  /** Linear velocity `[vx, vy, vz]` in world metres per second. */
  readonly metresPerSecond: readonly [number, number, number];

  /** Angular velocity `[wx, wy, wz]` in world radians per second. */
  readonly radiansPerSecond: readonly [number, number, number];

  /** Active attachment support body id at this instant; absent when unsupported. */
  readonly support?: string;
}
