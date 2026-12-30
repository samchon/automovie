import type { IAutoMovieModelConstraint } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Keep the front axle below the grip and both wheels inside the side frames. */
export function walkingFrameFits(
  grip: number,
): readonly IAutoMovieModelConstraint<"height" | "width" | "depth" | "diameter" | "wheelDiameter" | "wheelWidth">[] {
  return [
    {
      terms: { width: 1, diameter: -2, wheelWidth: -2 },
      minimum: 0,
      reason: "The wheels fit inside the front legs.",
    },
    {
      terms: { width: 1, diameter: scaled<never>(-1, sum<never>(1, grip)) },
      minimum: 0,
      open: "minimum",
      reason: "The left and right handgrips clear each other across the frame.",
    },
    {
      terms: { depth: 1, diameter: -1, wheelDiameter: -1 },
      minimum: 0,
      reason: "The rear feet stand clear of the front wheels.",
    },
    {
      terms: { height: 1, diameter: scaled<never>(-0.5, grip), wheelDiameter: -0.5 },
      minimum: 0,
      open: "minimum",
      reason: "The front uprights reach from the axles to the grip axes.",
    },
  ];
}
