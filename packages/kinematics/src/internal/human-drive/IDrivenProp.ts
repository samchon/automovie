import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { DriveStation } from "./DriveStation";
import type { DriveTravels } from "./DriveTravels";

export interface IDrivenProp {
  /** The same prop while a hand gives these joints their travel. */
  bent(travels: DriveTravels): IDrivenProp;
  station(site: string): DriveStation | undefined;
  readonly frame: Frame | undefined;
  travels(second: number): Pose["travels"];
  site(name: string, second: number, root: Frame): Frame | undefined;
  rests(name: string, interval: Interval): boolean;
  bound(interval: Interval): number | null;
}
