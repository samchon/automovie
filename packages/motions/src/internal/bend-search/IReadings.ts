import { AutoMovieCoreSwivelJointReadings } from "@automovie/core";

/** A joint's three axes as they read from the swivel. */
export type IReadings = Record<
  AutoMovieCoreSwivelJointReadings.Axis,
  AutoMovieCoreSwivelJointReadings.IRead
>;
