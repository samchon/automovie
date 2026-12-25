import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { HumanHipSizes } from "./HumanHipSizes";

/** A breadth and a depth that agree this closely, in millimetres, are the same to a calliper. */
const TOLERANCE: number = 1;

/**
 * Tell of the breadth of the hip and the depth over the buttocks where the
 * drawn body has others, because no hip of this girth has all three.
 */
export function missHumanHip(
  { hipBreadth, buttockDepth }: Pick<IAutoMovieHumanBodyMeasures, "hipBreadth" | "buttockDepth">,
  [, breadth, depth]: HumanHipSizes, miss: (measure: string, asked: number, drawn: number) => void,
): void {
  for (const [measure, asked, drawn] of [["hipBreadth", hipBreadth, breadth], ["buttockDepth", buttockDepth, depth]] as const)
    if (Math.abs(drawn - asked) > TOLERANCE) miss(measure, asked, drawn);
}
