import { quotient } from "../../authored-measures/quotient";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";
import { minus } from "./minus";
import { plus } from "./plus";
import { times } from "./times";

/**
 * The length between two places and the shortest turn from upright to the way of the second.
 *
 * Straight down has no shortest turn, so state the lower place first.
 */
export function spanning(
  from: PartPoint,
  to: PartPoint,
): Readonly<{ length: PartMeasure; turn: PartTurn }> {
  const x: PartMeasure = minus(to[0], from[0]);
  const y: PartMeasure = minus(to[1], from[1]);
  const z: PartMeasure = minus(to[2], from[2]);
  const across: PartMeasure = plus(squared(x), squared(z));
  const length: PartMeasure = { function: "sqrt", of: plus(across, squared(y)) };
  // The sum of upright and the way, which lies half-way between them.
  const upright: PartMeasure = plus(length, y);
  const whole: PartMeasure = { function: "sqrt", of: plus(across, squared(upright)) };
  return {
    length,
    turn: [quotient(z, whole), 0, times(-1, quotient(x, whole)), quotient(upright, whole)],
  };
}

function squared(length: PartMeasure): PartMeasure {
  return typeof length === "number"
    ? length * length
    : { operator: "*", left: length, right: length };
}
