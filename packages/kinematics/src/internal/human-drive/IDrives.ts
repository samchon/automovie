import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export interface IDrives {
  has(prop: string): boolean;
  at(prop: string, site: string | undefined, instant: Reader.IInstant, root?: Frame): Frame | undefined;
  pose(prop: string, instant: Reader.IInstant, root?: Frame): IAutoMovieMotionPose | undefined;
  // Metres per film second with the placed root held fixed.
  bound(prop: string, interval: IAutoMovieMotionInterval): number | null;
}
