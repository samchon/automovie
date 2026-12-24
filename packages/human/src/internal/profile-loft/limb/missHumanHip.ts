import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { sliceHumanSkin } from "./sliceHumanSkin";

/** A breadth and a depth that agree this closely, in millimetres, are the same to a calliper. */
const TOLERANCE: number = 1;

/**
 * Tell of the breadth of the hip and the depth over the buttocks where the
 * drawn body has others. The girth alone sets the size of the hip, since the
 * joints of the thighs hold them apart whatever its breadth is.
 */
export function missHumanHip(
  { hipBreadth, buttockDepth }: Pick<IAutoMovieHumanBodyMeasures, "hipBreadth" | "buttockDepth">,
  level: number, parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[], miss: (measure: string, asked: number, drawn: number) => void,
): void {
  const points: readonly (readonly [number, number])[] = sliceHumanSkin(level, parts);
  Object.entries({ hipBreadth, buttockDepth }).forEach(([measure, asked], axis) => {
    const places: number[] = points.map((point) => point[axis]!);
    const drawn: number = Math.max(...places) - Math.min(...places);
    if (Math.abs(drawn - asked) > TOLERANCE) miss(measure, asked, drawn);
  });
}
