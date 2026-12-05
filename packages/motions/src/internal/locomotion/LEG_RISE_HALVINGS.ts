import { LEG_RISE_RESOLVED } from "./LEG_RISE_RESOLVED";
import { LEG_RISE_STEEPEST } from "./LEG_RISE_STEEPEST";

/**
 * The halvings that take the widest bracket, `STEEPEST` degrees, under
 * `RESOLVED`: ⌈log₂(75 / 1e-7)⌉ = 30. The Illinois steps are allowed twice as
 * many, since a stale end is halved at least every second step (Dowell and
 * Jarratt 1971), and the bisection that follows closes whatever a kink left in
 * as many again.
 */
export const LEG_RISE_HALVINGS: number = Math.ceil(
  Math.log2(LEG_RISE_STEEPEST / LEG_RISE_RESOLVED),
);
