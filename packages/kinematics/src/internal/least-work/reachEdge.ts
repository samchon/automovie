import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import { followRound } from "./followRound";
import { sampleStatement } from "./sampleStatement";
import { statementBounds } from "./statementBounds";
import { statementInterval } from "./statementInterval";

/**
 * Let a missed time reach the edge of its statement where the movement gets there at a wrong speed.
 *
 * Two frames that are held at each other have the same speed as long as they are, up to the edge of that
 * time. With another speed `v` there they miss the place by less than the tolerance only in the last `tolerance / v`
 * seconds, so the edge itself counts as met. A correction that ends there with no change of the speed
 * cannot mend that. The cubic over the missed `t` seconds that has this speed at its end still strays by
 * `4 v t / 27`, a third of the time before the edge. Only where this is within the tolerance does the
 * edge stay as it is.
 *
 * A direction with a range may be left at any speed and does not count. An edge over which a difference
 * runs out, or at which the place is missed too, is not looked at.
 */
export function reachEdge(
  props: AutoMovieKinematicsBaseChecking.IProps,
  finding: IFinding,
): IFinding {
  const { staging, schedule } = props;
  const { statement: number, interval } = finding;
  if (number < 0 || interval.start === interval.end) return finding;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { statement } = one;
  const isHeld: boolean = statement.type === "relation" ||
    (statement.type === "goal" && statement.aim.type === "frame");
  if (!isHeld) return finding;
  const whole: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
  if (whole === null) return finding;
  const runsOut = (edge: "begin" | "end"): boolean =>
    statement.type === "relation" && (statement[edge]?.over ?? 0) > 0;
  return {
    ...finding,
    interval: {
      start: whole.start < interval.start && !runsOut("begin") && isLeftAtSpeed(whole.start, "right", interval.end - whole.start)
        ? whole.start
        : interval.start,
      end: interval.end < whole.end && !runsOut("end") && isLeftAtSpeed(whole.end, "left", whole.end - interval.start)
        ? whole.end
        : interval.end,
    },
  };

  /** Whether the place holds at an edge, but not the speed with which a cubic over some seconds gets there. */
  function isLeftAtSpeed(edge: number, side: AutoMovieCompilerSide, seconds: number): boolean {
    const read: ISampled | string = sampleStatement(props, {
      number, wanted: null, bounds: statementBounds(one, schedule.seconds), rolled: followRound(props, number),
    }, edge, side);
    return typeof read !== "string" && read.weight <= 1 && read.rows.some(
      ({ least, most, change, leastRate, tolerance }: ISampledRow): boolean =>
        least === most && change !== null && (4 * Math.abs(change - leastRate) * seconds) / 27 > tolerance,
    );
  }
}
