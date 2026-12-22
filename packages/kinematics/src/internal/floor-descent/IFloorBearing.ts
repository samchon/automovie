import type { IAutoMoviePerformanceReader as Reader, IAutoMovieVector3 } from "@automovie/interface";

/** One part of the body that bears in a posture on the floor. */
export interface IFloorBearing {
  part: Reader.IContact["part"];

  /** The rig's site that touches. */
  site: string;
  kind: Reader.IContact["kind"];
  region?: Reader.IContact["region"];

  /** What it bears on where that is another part of a prop than the rest of the body lies on. */
  support?: Reader.IContact["support"];

  /** The world place that a declaration states. The posture decides it when absent. */
  at?: IAutoMovieVector3;

  /** World metres that it lands ahead of where the posture has it, as half a stride of a crawl. */
  ahead?: IAutoMovieVector3;

  /** Whether the part leaves the place it had before and lands anew, as the foot that steps back into a kneel. */
  fresh?: boolean;
}
