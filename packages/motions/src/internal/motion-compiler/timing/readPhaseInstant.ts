import type {
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseMotion } from "../diagnostics/refuseMotion";

/** The shared start instant name of every motion clock. */
const START: string = "start";

/** The shared end instant name of every motion clock. */
const END: string = "end";

/**
 * The action second of an instant a declaration names, or a finding on its
 * axis where the clock has no such phase, alias, `start` or `end`.
 */
export function readPhaseInstant<Instant extends string>(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject">,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  instant: Instant,
  axis: string,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const known: Set<string> = new Set([
    START,
    END,
    ...phases.clock.instants.map(
      ({ name }: IAutoMovieMotionClockInstant): string => name,
    ),
    ...phases.events().map(({ name }: IAutoMovieMotionEvent): string => name),
  ]);
  return known.has(instant)
    ? { success: true, value: phases.time(instant) }
    : refuseMotion({
        kind: "parameter",
        performer: context.subject,
        axis,
        value: instant,
        feasible: { kind: "alternatives", values: [...known] },
        reason: "the clock has no instant with this name",
        fix: "use a phase name, a declared alias, start or end",
      }, context.offset);
}
