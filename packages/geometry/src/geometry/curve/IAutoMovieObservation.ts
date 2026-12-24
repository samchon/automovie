import type { IAutoMovieContourLoft64 } from "@automovie/interface";

/** Per-call work and qualification, independent of renderable geometry. */
export type IAutoMovieObservation = Omit<
  NonNullable<IAutoMovieContourLoft64.IResult["stripObservations"]>[number],
  "beforeMm" | "afterMm" | "group"
>;
