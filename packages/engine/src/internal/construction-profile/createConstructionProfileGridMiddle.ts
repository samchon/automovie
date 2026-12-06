import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

/** Read an interval's midpoint; refuses one not strictly inside. */
export function createConstructionProfileGridMiddle(a: number, b: number): number {
  const value: number = a + (b - a) / 2;
  if (value <= a || value >= b)
    AutoMovieEngineLoftAdmissionError.refuse(
      "Original profile grid has no representable interior subdivision.",
    );
  return value;
}
