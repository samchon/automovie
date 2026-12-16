import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

/**
 * An earlier plan's solution on a new span's seconds: each knot keeps its share
 * of its own phrase, the reach, the hold or the return, so a hold knot stays a
 * hold knot. A path keeps its shape under a change of its time's scale
 * (Hollerbach 1984, "Dynamic scaling of manipulator trajectories"), which is
 * what a replan over a longer span asks.
 * Parameter earlier: The earlier plan's solution and the span it was reached on.
 * Parameter span: The new span.
 * Returns: The solution's state on the new span's seconds; none where the knots
 * would not stay in order, a phrase the new span has no time for.
 */
export function motionHumanArmRetimed(
  earlier: IAutoMovieMotionHumanArmPlanned.IWarm,
  span: IAutoMovieMotionHumanArmPlanned.ISpan,
): IAutoMovieMotionHumanArmTrajectory.IState | undefined {
  const before: IAutoMovieMotionHumanArmPlanned.ISpan = earlier.span;
  const reach: (t: number) => number = prepareCarried(
    before.start,
    before.ready,
    span.start,
    span.ready,
  );
  const hold: (t: number) => number = prepareCarried(
    before.ready,
    before.relax,
    span.ready,
    span.relax,
  );
  const back: (t: number) => number = prepareCarried(
    before.relax,
    before.end,
    span.relax,
    span.end,
  );
  const state: IAutoMovieMotionHumanArmTrajectory.IState = earlier.state;
  const times: number[] = state.times.map((t: number): number =>
    t <= before.ready ? reach(t) : t <= before.relax ? hold(t) : back(t),
  );
  for (let k: number = 1; k < times.length; ++k)
    if (times[k]! <= times[k - 1]!) return undefined;
  return { times, x: state.x, penalty: state.penalty };
}

/**
 * A second of one phrase at the same ratio of another, the other's start where
 * the first has no length.
 */
function prepareCarried(
  a: number,
  b: number,
  p: number,
  q: number,
): (t: number) => number {
  const length: number = b - a;
  const carried: number = q - p;
  return b > a
    ? (t: number): number => p + ((t - a) / length) * carried
    : (): number => p;
}
