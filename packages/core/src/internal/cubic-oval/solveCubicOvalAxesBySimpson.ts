import type { IAutoMovieCubicOval64 } from "@automovie/interface";

import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";

/**
 * Resolve breadth and depth at a fixed breadth/depth ratio from a girth using
 * the Simpson perimeter; an unrepresentable positive result throws RangeError.
 */
export function solveCubicOvalAxesBySimpson(
  girthMm: number,
  breadthOverDepth: number = 1,
): IAutoMovieCubicOval64.IAxesBySimpsonResult {
  if (girthMm <= 0 || breadthOverDepth <= 0)
    throw new Error("Positive girth and independent breadth/depth required");
  // Homogeneity lets the quadrature use a largest diameter of one, so a
  // representable aspect ratio cannot overflow its derivative accumulation.
  const breadth: number = breadthOverDepth >= 1 ? 1 : breadthOverDepth;
  const depth: number = breadthOverDepth >= 1 ? 1 / breadthOverDepth : 1;
  const ratio: number = girthMm /
    measureCubicOvalPerimeterBySimpson(breadth, depth);
  const breadthMm: number = breadth * ratio;
  const depthMm: number = depth * ratio;
  if (![breadthMm, depthMm].every((value: number): boolean => value > 0))
    throw new RangeError(
      "Cubic oval diameters must be representable positive lengths",
    );
  return { breadthMm, depthMm };
}
