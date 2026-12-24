import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IRecord } from "./IRecord";
import type { IRoot } from "./inputs/IRoot";

/** An answer that a computation read. */
export interface IRecordEdge {
  readonly type: "record";
  readonly record: IRecord;
  readonly version: string;

  /** Number of the answer that was seen. */
  serial: number;

  /** Inline declarations that the reader itself added for this call. */
  readonly inner: readonly IRoot[];

  /** The seconds that were read. Null: all of them. */
  readonly seconds: IAutoMovieMotionInterval | null;
}
