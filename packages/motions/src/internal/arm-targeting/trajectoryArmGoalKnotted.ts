import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

/**
 * A span with the plan's events inside its hold as its knots
 * (`IAutoMovieMotionHumanArmPlanned.ISpan.knots`): each event carries the
 * goal's pose at its instant, so the trajectory has a waypoint there, as trajopt
 * imposes a pose term at a timestep (github.com/joschu/trajopt,
 * `src/trajopt/problem_description.cpp`; Schulman et al. 2014, IJRR 33:1251,
 * section VII-B). The hold's own ends are waypoints already.
 * Parameter span: The span, seconds since the plan's start.
 * Parameter events: The plan's events, seconds since the plan's start.
 * Returns: The span with its knots, ascending and without repeats; the span
 * itself when no event lies inside its hold.
 */
export function trajectoryArmGoalKnotted(
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
  events: readonly number[],
): IAutoMovieMotionHumanArmPlanned.ISpan {
  const inside: number[] = events.filter(
    (t: number): boolean => t > span.ready + 1e-9 && t < span.relax - 1e-9,
  );
  if (inside.length === 0) return span;
  const knots: number[] = [...(span.knots ?? []), ...inside]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (t: number, i: number, all: readonly number[]): boolean =>
        i === 0 || t !== all[i - 1],
    );
  return { ...span, knots };
}
