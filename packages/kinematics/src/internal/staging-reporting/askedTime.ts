import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { nameStatement } from "../motion-measuring/nameStatement";
import { momentSide } from "./momentSide";
import { nameMoment } from "./nameMoment";
import { statementBodies } from "./statementBodies";

/**
 * Find the seconds in which a statement is asked, or what kept it from having any.
 *
 * It ends at the first of its cuts that comes. A begin that never came is named by its
 * moment, and so is a cut that came no later than the begin. A statement without a moment is
 * named itself.
 */
export function askedTime(
  context: IMeasureContext,
  resolved: IAutoMovieResolvedStatement,
): IAskedTime | string {
  const { motion, schedule: { seconds }, staging } = context;
  const { start: first, end: last } = motion.interval;
  const whole: IAutoMovieMotionInterval | null = statementInterval(
    resolved,
    context.schedule,
  );
  if (!whole) {
    if (resolved.from < 0) return nameStatement(resolved.address);
    const begin: number = seconds[resolved.from]!;
    return nameMoment(
      staging,
      [...resolved.cuts].find((cut) => seconds[cut]! <= begin) ?? resolved.from,
    );
  }
  if (whole.start > last || whole.end < first)
    return `motion at ${nameMoment(staging, resolved.from)}`;
  const start: number = Math.max(whole.start, first);
  const interval: IAutoMovieMotionInterval = {
    start,
    end: Math.max(start, Math.min(whole.end, last)),
  };
  const explicitSide: AutoMovieCompilerSide | undefined =
    "when" in resolved.statement &&
    resolved.statement.when.type === "moment"
      ? resolved.statement.when.side
      : undefined;
  return {
    whole,
    interval,
    side: explicitSide ?? momentSide(motion, statementBodies(resolved), start),
  };
}

/** When a statement is asked. */
interface IAskedTime {
  /** All its seconds, also those that the motion does not cover. */
  readonly whole: IAutoMovieMotionInterval;

  /** Its seconds inside the motion. Equal ends are one moment. */
  readonly interval: IAutoMovieMotionInterval;

  /** From which side one moment is read. */
  readonly side: AutoMovieCompilerSide;
}
