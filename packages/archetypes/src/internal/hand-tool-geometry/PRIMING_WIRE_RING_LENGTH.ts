import { combine } from "../model-laws/combine";
import { PRIMING_WIRE_DIAMETER } from "./PRIMING_WIRE_DIAMETER";
import { PRIMING_WIRE_RING_DIAMETER } from "./PRIMING_WIRE_RING_DIAMETER";

/**
 * The length of wire in the ring, metres: its circumference at the wire's
 * centre line.
 */
export const PRIMING_WIRE_RING_LENGTH: number = combine(
  [Math.PI, PRIMING_WIRE_RING_DIAMETER],
  [-Math.PI, PRIMING_WIRE_DIAMETER],
);
