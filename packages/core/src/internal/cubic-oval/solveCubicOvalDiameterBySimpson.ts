import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { measureCubicOvalPerimeterBySimpson } from "./measureCubicOvalPerimeterBySimpson";

/**
 * Resolve the second diameter from a girth and a fixed first diameter by at
 * most 64 bisections of the Simpson perimeter, stopping when the bracket
 * cannot refine in binary64.
 */
export function solveCubicOvalDiameterBySimpson(
  girthMm: number,
  breadthMm: number,
): number {
  if (breadthMm <= 0 || girthMm <= 2 * breadthMm)
    throw new Error("Girth must exceed the collapsed section perimeter");
  return bracketedBisection(
    (diameter: number): boolean =>
      measureCubicOvalPerimeterBySimpson(breadthMm, diameter) < girthMm,
    0,
    girthMm / 2,
    girthMm * powBinary64(2, -64.5),
    "middle",
  );
}
