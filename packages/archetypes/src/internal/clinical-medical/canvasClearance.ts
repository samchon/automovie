import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** The underside of the canvas rests on top of the poles before the stretcher is loaded. */
export function canvasClearance(sag = 0): IAutoMovieModelConstraint<"footHeight" | "poleDiameter"> {
  return {
    terms: { footHeight: 1, poleDiameter: 1 },
    minimum: sag,
    reason: "The loaded canvas stays off the ground.",
  };
}
