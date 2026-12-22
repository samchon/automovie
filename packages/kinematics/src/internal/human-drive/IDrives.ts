import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { DriveStation } from "./DriveStation";
import type { DriveTravels } from "./DriveTravels";
import type { IDriveModel } from "./IDriveModel";

export interface IDrives {
  /** Props whose joints turn with the bodies that hold them. */
  readonly bending?: {
    /** The joints and affordances of a prop that a hand is to bend. */
    model(prop: string): Pick<IDriveModel, "joints" | "affordances"> | undefined;
    /** The same drives with the travels that the hands have given to these props. */
    bent(travels: ReadonlyMap<string, DriveTravels>): IDrives;
  };
  /** Opposite material contact in the named surface frame for a spherical pinch. */
  opposite?(prop: string, site: string): Frame | undefined;
  crankRadius(prop: string, site: string): number | undefined;
  station(prop: string, site: string): DriveStation | undefined;
  has(prop: string): boolean;
  rests?(prop: string, site: string, interval: IAutoMovieMotionInterval): boolean;
  at(prop: string, site: string | undefined, instant: Reader.IInstant, root?: Frame): Frame | undefined;
  pose(prop: string, instant: Reader.IInstant, root?: Frame): IAutoMovieMotionPose | undefined;
  // Metres per film second with the placed root held fixed.
  bound(prop: string, interval: IAutoMovieMotionInterval): number | null;
}
