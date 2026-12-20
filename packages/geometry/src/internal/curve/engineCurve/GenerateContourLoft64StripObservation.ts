import type { IAutoMovieContourLoft64 } from "@automovie/interface";

export type GenerateContourLoft64StripObservation = Omit<
  NonNullable<IAutoMovieContourLoft64.IResult["stripObservations"]>[number],
  "beforeMm" | "afterMm" | "group"
>;
