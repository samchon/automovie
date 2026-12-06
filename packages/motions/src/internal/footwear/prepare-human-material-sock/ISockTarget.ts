import type { IAutoMovieVector3 } from "@automovie/interface";

/** One ankle stop or pass of the foot's track. */
export interface ISockTarget {
  /** The cue the target serves. */
  cue: "entry" | "retreat" | "ready" | "opening" | "clear";

  /** The action second. */
  time: number;

  /** The ankle, world metres. */
  point: IAutoMovieVector3;
}
