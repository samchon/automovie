import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { DriveStation } from "./DriveStation";

export interface IDrives {
  /** Opposite material contact in the named surface frame for a spherical pinch. */
  opposite?(prop: string, site: string): Frame | undefined;
  crankRadius(prop: string, site: string): number | undefined;
  station(prop: string, site: string): DriveStation | undefined;
  has(prop: string): boolean;
  rests?(
    prop: string,
    site: string,
    interval: IAutoMovieMotionInterval,
  ): boolean;
  at(
    prop: string,
    site: string | undefined,
    instant: Reader.IInstant,
    root?: Frame,
  ): Frame | undefined;
  pose(
    prop: string,
    instant: Reader.IInstant,
    root?: Frame,
  ): IAutoMovieMotionPose | undefined;
  // Metres per film second with the placed root held fixed.
  bound(prop: string, interval: IAutoMovieMotionInterval): number | null;
}
