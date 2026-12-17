import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Skeletal stations measured along the floor-to-crown line, in millimetres. */
export interface IHumanTrunkAxis {
  /** Unit direction towards the crown. */
  readonly tangent: AutoMovieVector3Tuple;
  /** Projected midpoint of the hip centres. */
  readonly hipStationMm: number;
  /** Projected thorax origin. */
  readonly suprasternaleStationMm: number;
  /** Projected midpoint of the tragia. */
  readonly bitragionStationMm: number;
  /** Distance from the axis origin to the crown. */
  readonly endStationMm: number;
}
