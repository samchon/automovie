import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** One part of the body that bears in a rest on the floor. */
export interface IFloorBearing {
  readonly part: Reader.IContact["part"];
  readonly kind: Reader.IContact["kind"];
  readonly region?: Reader.IContact["region"];

  /** The measured site that touches. Absent where the lowest surface of the trunk bears. */
  readonly site?: string;
}
