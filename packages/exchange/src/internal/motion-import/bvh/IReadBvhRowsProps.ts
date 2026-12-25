import type {
  IAutoMovieMotionImport,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";

/** The motion rows of a file and how their columns move the joints. */
export interface IReadBvhRowsProps {
  /** Cursor before the first row. */
  input: IBvhInput;
  joints: readonly IBvhJoint[];
  /** Declared number of rows, or `null` to read to the end. */
  frames: number | null;
  /** Seconds between two rows. */
  step: number;
  /** Greatest number of times and values that the tracks may hold. */
  maxValues: number;
  /** Brings a point of the file to metres and world axes. */
  point: (value: IAutoMovieVector3) => IAutoMovieVector3;
  /** World directions of the file's X, Y and Z axes. */
  axes: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  findings: IAutoMovieMotionImport.IFinding[];
}
