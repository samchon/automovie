import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IWayJoint } from "./IWayJoint";

/** A declared path between the moment at which it is laid and the one at which it is played. */
export interface IWay {
  /** Number of the path among the statements. */
  readonly statement: number;

  /** The path. */
  readonly path: Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "path" }>;

  /** The frame that follows it. */
  readonly frame: IAutoMovieResolvedFrame;

  /** The frame in which it is stated. */
  readonly in: IAutoMovieResolvedFrame;

  /** What it is laid from, without the seconds of its points. */
  readonly course: AutoMovieKinematicsPathLaying.ICourse;

  /**
   * Numbers of the moments of the points behind the begin, or `null` when one of them has
   * none. Then the way has a shape before its times are known.
   */
  readonly moments: Int32Array | null;

  /** Points with a moment on a way whose shape needs none: the point and its moment. */
  readonly marks: readonly (readonly [point: number, moment: number])[];

  /** Its shape, or `null` when that waits for the seconds of its points. */
  readonly laid: AutoMovieKinematicsPathLaying.ILaid | null;

  /** What moves along it with its limits, in the order in which its timing numbers them. */
  readonly along: readonly AutoMovieKinematicsPathTiming.ITrack[];

  /** Joint curves fitted to a path in the body's own frame, over its parameter. */
  readonly joints?: readonly IWayJoint[];

  /** Its timing without a stated duration, or `null` when no limit gives one. */
  readonly shortest: AutoMovieKinematicsPathTiming.ITiming | null;
}
