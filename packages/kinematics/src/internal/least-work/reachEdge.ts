import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFinding } from "./IFinding";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { IStatementLook } from "./IStatementLook";
import { followRound } from "./followRound";
import { sampleStatement } from "./sampleStatement";
import { statementBounds } from "./statementBounds";
import { statementInterval } from "./statementInterval";

/**
 * Prepare to let a missed time reach the edge of its statement where the movement gets there at a wrong speed.
 *
 * Two frames that are held at each other have the same speed as long as they are, up to the edge of that
 * time. With another speed `v` there they miss the place by less than the tolerance only in the last `tolerance / v`
 * seconds, so the edge itself counts as met. A correction that ends there with no change of the speed
 * cannot mend that. The cubic over the missed `t` seconds that has this speed at its end still strays by
 * `4 v t / 27`, a third of the time before the edge. Only where this is within the tolerance does the
 * edge stay as it is.
 *
 * A direction with a range may be left at any speed and does not count. An edge over which a difference
 * runs out, or at which the place is missed too, is not looked at. However often a statement is missed,
 * each of its edges is read once.
 */
export function reachEdge(
  props: AutoMovieKinematicsBaseChecking.IProps,
): (
  finding: IFinding,
) => IFinding {
  const { staging, schedule } = props;
  /** By statement. */
  const known: Map<number, IHeldEdges | null> = new Map();
  return (finding) => {
    const { statement: number, interval: { start, end } } = finding;
    if (number < 0 || start === end) return finding;
    let edges: IHeldEdges | null | undefined = known.get(number);
    if (edges === undefined) {
      edges = readEdges(number);
      known.set(number, edges);
    }
    if (edges === null) return finding;
    const { whole, begin, last } = edges;
    return {
      ...finding,
      interval: {
        start: whole.start < start && isLeftAtSpeed(begin(), end - whole.start)
          ? whole.start
          : start,
        end: end < whole.end && isLeftAtSpeed(last(), whole.end - start)
          ? whole.end
          : end,
      },
    };
  };

  /** The edges of a statement that holds a frame, or `null` for every other one. */
  function readEdges(number: number): IHeldEdges | null {
    const one: IAutoMovieResolvedStatement = staging.statements[number]!;
    const { statement } = one;
    const isHeld: boolean = statement.type === "relation" ||
      (statement.type === "goal" && statement.aim.type === "frame");
    const whole: IAutoMovieMotionInterval | null = isHeld
      ? statementInterval(one, schedule)
      : null;
    if (whole === null) return null;
    let look: IStatementLook | undefined;
    const read = (
      edge: "begin" | "end",
      second: number,
      side: AutoMovieCompilerSide,
    ): (() => readonly ISampledRow[]) => {
      let rows: readonly ISampledRow[] | undefined;
      return () => {
        rows ??= sample();
        return rows;
      };

      /** What holds one place there, or nothing where the place is missed or its difference runs out. */
      function sample(): readonly ISampledRow[] {
        if (statement.type === "relation" && (statement[edge]?.over ??
          0) > 0)
          return [];
        look ??=
          { number, wanted: null, bounds: statementBounds(one, schedule.seconds), rolled: followRound(props, number) };
        const sampled: ISampled | string = sampleStatement(
          props,
          look,
          second,
          side,
        );
        return typeof sampled === "string" || sampled.weight > 1
          ? []
          : sampled.rows.filter(({ least, most }) => least === most);
      }
    };
    return {
      whole,
      begin: read("begin", whole.start, "right"),
      last: read("end", whole.end, "left"),
    };
  }
}

/** The edges of a statement that holds a frame, with the rows of those at which the place holds. */
interface IHeldEdges {
  /** Seconds in which the statement counts. */
  readonly whole: IAutoMovieMotionInterval;

  readonly begin: () => readonly ISampledRow[];
  readonly last: () => readonly ISampledRow[];
}

/** Whether a cubic over some seconds that gets to an edge with the speed there strays from the place. */
function isLeftAtSpeed(rows: readonly ISampledRow[], seconds: number): boolean {
  return rows.some(({ change, leastRate, tolerance }): boolean =>
    change !== null && (4 * Math.abs(change - leastRate) * seconds) / 27 > tolerance);
}
