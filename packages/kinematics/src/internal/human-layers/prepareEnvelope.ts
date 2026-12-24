import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanEnvelope,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

/**
 * Bind the coming and going of a shown shape to the film clock, null when a cut
 * comes before it starts.
 *
 * A cut multiplies the running weight by a falling step as long as the shape's
 * own last ramp.
 *
 * @param producer Who refuses an envelope that cannot be shown.
 * @param interval The film's interval.
 */
export function prepareEnvelope(
  producer: string,
  row: Pick<Reader.IAction, "performer" | "action" | "instants" | "interval">,
  envelope: IAutoMovieMotionHumanEnvelope,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResult<prepareEnvelope.IOutput | null, IAutoMovieCompilerFinding, null> {
  const seconds: number[] = [];
  for (
    const name of
    [envelope.onset, envelope.hold, envelope.offset, envelope.end]
  ) {
    const second: number | undefined = row.instants.find(
      (item) => item.name === name,
    )?.filmSecond;
    if (second === undefined)
      return motionFailure(producer, "reference", name, "an instant of the enclosing action",
        `Action ${row.action} of ${row.performer} names no instant "${name}".`, [row.action, name]);
    if (second < (seconds.at(-1) ?? second))
      return motionFailure(producer, "timing", name, "instants in time order",
        `Action ${row.action} of ${row.performer} reaches "${name}" before the instant it follows.`, [row.action, name]);
    seconds.push(second);
  }
  const [onset, hold, offset, last] = seconds as [number, number, number, number];
  if (
    (onset === hold &&
    onset > interval.start) ||
    (offset === last &&
    last < interval.end)
  )
    return motionFailure(producer, "timing", row.action, "a shape that comes and goes over some time inside the film",
      `The shape of ${row.action} on ${row.performer} would step on or off.`, [row.action]);

  const cut: number = row.interval.end;
  if (cut <= onset && cut < interval.end) return { success: true, value: null };
  const released: boolean = cut < last && cut < interval.end;
  if (released && offset === last)
    return motionFailure(producer, "timing", row.action, "a last ramp for the cut shape",
      `Action ${row.action} of ${row.performer} is cut while its shape stands to the end of the film.`, [row.action]);
  const end: number = released ? Math.min(last, cut + last - offset) : last;
  const { share } = Sampling.prepareMinimumJerk();
  return {
    success: true,
    value: {
      start: onset,
      end,
      at: (second) => {
        if (second < onset || second > end) return 0;
        const shown: number = second < hold
          ? share((second - onset) / (hold - onset))
          : second <= offset
            ? 1
            : 1 - share((second - offset) / (last - offset));
        return released && second > cut
          ? shown * (1 - share((second - cut) / (last - offset)))
          : shown;
      },
    },
  };
}

export namespace prepareEnvelope {
  export interface IOutput extends IAutoMovieMotionInterval {
    /** How far the shape is there at a film second, from 0 to 1. */
    at(filmSecond: number): number;
  }
}
