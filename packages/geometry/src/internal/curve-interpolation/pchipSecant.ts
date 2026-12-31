import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { measurePchipSecant } from "./measurePchipSecant";

/** Measure a secant that must be representable. Throws when it is not. */
export function pchipSecant(start: number, end: number, width: number): number {
  const slope: number = measurePchipSecant(start, end, width);
  // A narrow interval may require an unrepresentable derivative.
  if (overflowsBinary64(slope)) throw new Error("Spline secants must be finite");
  return slope;
}
