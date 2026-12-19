import type {
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The action second of an instant a declaration names, or a finding on its
 * axis where the clock has no such phase, alias, `start` or `end`.
 *
 * The known names are the contract's shared ends and every instant and event
 * the phases declare; the second itself comes from the clock's own reader.
 */
export function readPhaseInstant<Instant extends string>(
  context: Pick<IAutoMovieMotionHumanActionContext, "offset" | "subject">,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  instant: Instant,
  axis: string,
): IAutoMovieResult<number, IAutoMovieMotionError, null> {
  const known: Set<string> = new Set([
    "start",
    "end",
    ...phases.clock.instants.map(
      ({ name }: IAutoMovieMotionClockInstant): string => name,
    ),
    ...phases.events().map(({ name }: IAutoMovieMotionEvent): string => name),
  ]);
  return known.has(instant)
    ? { success: true, value: phases.time(instant) }
    : refuseHumanMotion({
        kind: "parameter",
        performer: context.subject,
        axis,
        value: instant,
        feasible: { kind: "alternatives", values: [...known] },
        reason: "the clock has no instant with this name",
        fix: "use a phase name, a declared alias, start or end",
      }, context.offset);
}
