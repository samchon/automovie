import { HUMAN_TIMING_AMPLITUDE } from "../../internal/authored-motion-timing/HUMAN_TIMING_AMPLITUDE";
import { HUMAN_TIMING_INTERCEPT } from "../../internal/authored-motion-timing/HUMAN_TIMING_INTERCEPT";
import { HUMAN_TIMING_SHORTEST } from "../../internal/authored-motion-timing/HUMAN_TIMING_SHORTEST";
import { HUMAN_TIMING_WIDTH } from "../../internal/authored-motion-timing/HUMAN_TIMING_WIDTH";

/*
 * The time of a movement that stops on a target.
 * Parameter width: The target's width across the grip or the touch, metres; 0 for
 * a point.
 * Returns: The reader of the seconds from the metres travelled.
 */
export function prepareHumanTimingAimed(
  width: number,
): (distance: number) => number {
  const stop: number = HUMAN_TIMING_WIDTH * Math.max(0, width);
  return (distance: number): number =>
    HUMAN_TIMING_INTERCEPT +
    HUMAN_TIMING_AMPLITUDE * Math.log10(1000 * Math.max(HUMAN_TIMING_SHORTEST, distance)) +
    stop;
}
