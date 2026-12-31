import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** Leave an exposed white shaft between the lower segment and the grip. */
export const LONG_CANE_SPAN: IAutoMovieModelConstraint<"length" | "foot" | "gripLength"> = {
  terms: { length: 1, foot: -1, gripLength: -1 },
  minimum: 0,
  open: "minimum",
  reason: "The handle enters the lower segment or leaves no exposed white shaft.",
};
