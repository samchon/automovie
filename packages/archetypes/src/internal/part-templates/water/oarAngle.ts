import { quotient } from "../../authored-measures/quotient";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { hypotenuse } from "../mechanism/hypotenuse";
import { plus } from "../mechanism/plus";

/**
 * How far an oar turns down from level about its lock until one place on it is at a height, degrees.
 *
 * @param out How far the place lies outboard of the lock along the oar, metres.
 * @param above How far it lies over the line of the oar while that is level, metres.
 * @param drop How far under the lock it comes, metres.
 */
export function oarAngle(out: PartMeasure, above: PartMeasure, drop: PartMeasure): PartMeasure {
  return plus(
    { function: "asin", of: quotient(drop, hypotenuse(out, above)) },
    { function: "atan", of: quotient(above, out) },
  );
}
