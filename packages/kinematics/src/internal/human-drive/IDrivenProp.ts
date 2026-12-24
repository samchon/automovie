import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionInterval as Interval,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

import type { DriveStation } from "./DriveStation";

export interface IDrivenProp {
  station(site: string): DriveStation | undefined;
  readonly frame: Frame | undefined;
  travels(second: number): Pose["travels"];
  site(name: string, second: number, root: Frame): Frame | undefined;
  rests(name: string, interval: Interval): boolean;
  bound(interval: Interval): number | null;
}
