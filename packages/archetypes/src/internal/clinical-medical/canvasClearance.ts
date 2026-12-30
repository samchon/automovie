import type { IAutoMovieModelConstraint } from "@automovie/interface";

/** The underside of the canvas rests on top of the poles before the stretcher is loaded. */
export function canvasClearance(loaded: boolean): IAutoMovieModelConstraint<"footHeight" | "poleDiameter" | "sag"> {
  return {
    terms: { footHeight: 1, poleDiameter: 1, ...(loaded ? { sag: -1 } : {}) },
    minimum: 0,
    reason: "The loaded canvas stays off the ground.",
  };
}
