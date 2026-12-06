import { AutoMovieEngineSwivelJointReadings } from "@automovie/engine";

/** A joint's three axes as they read from the swivel. */
export type IReadings = Record<
  AutoMovieEngineSwivelJointReadings.Axis,
  AutoMovieEngineSwivelJointReadings.IRead
>;
