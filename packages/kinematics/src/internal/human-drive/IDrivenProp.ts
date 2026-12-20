import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export interface IDrivenProp {
  readonly frame: Frame | undefined;
  travels(second: number): Pose["travels"];
  site(name: string, second: number, root: Frame): Frame | undefined;
  bound(interval: Interval): number | null;
}
