import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Cut an interval to the seconds at which every body exists that some frames are read from, or
 * answer `null` when there are none.
 *
 * A held frame needs its sources only at the moment it names.
 * A frame with a delay goes on behind the end of its bodies for as long as that.
 */
export function lifeOfFrames(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  frames: readonly IAutoMovieResolvedFrame[],
  interval: IAutoMovieMotionInterval,
): IAutoMovieMotionInterval | null {
  const { start, end } = cut(interval, frames.map(lifeOf));
  return start <= end ? { start, end } : null;

  function lifeOf(frame: IAutoMovieResolvedFrame): IAutoMovieMotionInterval {
    if (frame.type !== "derived")
      return frame.body === -1 ? ALWAYS : lifeOfBody(frame.body);
    const { rule, bodies, of } = frame;
    const own: IAutoMovieMotionInterval = cut(ALWAYS, [
      ...Array.from(bodies, lifeOfBody),
      ...of.map(lifeOf),
    ]);
    if (own.start > own.end) return NEVER;
    if (rule.type === "held") {
      const at: number = seconds[frame.moment]!;
      return seconds[0]! <= at && at <= seconds[1]! && own.start <= at && at <= own.end
        ? ALWAYS
        : NEVER;
    }
    return rule.type === "delayed"
      ? { start: own.start, end: own.end + rule.seconds }
      : own;
  }

  function lifeOfBody(body: number): IAutoMovieMotionInterval {
    const { from, to } = staging.bodies[body]!;
    return { start: seconds[from]!, end: seconds[to]! };
  }
}

const NEVER: IAutoMovieMotionInterval = { start: Infinity, end: -Infinity };
const ALWAYS: IAutoMovieMotionInterval = { start: -Infinity, end: Infinity };

/** What some times have in common with one. */
function cut(
  { start, end }: IAutoMovieMotionInterval,
  others: readonly IAutoMovieMotionInterval[],
): IAutoMovieMotionInterval {
  return {
    start: Math.max(start, ...others.map((one) => one.start)),
    end: Math.min(end, ...others.map((one) => one.end)),
  };
}
