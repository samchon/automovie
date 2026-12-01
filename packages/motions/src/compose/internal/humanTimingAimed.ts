import { HUMAN_TIMING_INTERCEPT } from "./HUMAN_TIMING_INTERCEPT";
import { HUMAN_TIMING_AMPLITUDE } from "./HUMAN_TIMING_AMPLITUDE";
import { HUMAN_TIMING_WIDTH } from "./HUMAN_TIMING_WIDTH";
import { HUMAN_TIMING_SHORTEST } from "./HUMAN_TIMING_SHORTEST";

/*
 * The time of a movement that stops on a target.
 * Parameter distance: Metres travelled.
 * Parameter width: The target's width across the grip or the touch, metres; 0 for
 * a point.
 * Returns: Seconds.
 */
export function humanTimingAimed(distance: number, width: number): number {
  return (
    HUMAN_TIMING_INTERCEPT +
    HUMAN_TIMING_AMPLITUDE * Math.log10(1000 * Math.max(HUMAN_TIMING_SHORTEST, distance)) +
    HUMAN_TIMING_WIDTH * Math.max(0, width)
  );
}
