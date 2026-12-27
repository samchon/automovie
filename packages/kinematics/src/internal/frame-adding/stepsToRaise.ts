import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { comparedFrames } from "../least-work/comparedFrames";
import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { statementInterval } from "../schedule-setting/statementInterval";
import { joinedLinks } from "./joinedLinks";

/**
 * Tell which steps have to be done before a frame is led to where an addition wants it.
 *
 * A step leads the frames of its own bodies. What a relation holds to such a frame all along has to go with it.
 * Until the step of that other body is done, the body stands somewhere else, and afterwards it must not be
 * left behind. So the frame is led once, after the last of these steps, together with the bodies of them all.
 * Frames that move one body in one step are led at one time, since they need one pose.
 *
 * @param pieces The movement. What a relation carries hangs on the link anyway, so nothing waits for it.
 * @returns Each frame with its steps in rising order, once for each step that works on its bodies.
 */
export function stepsToRaise(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  frames: readonly AutoMovieKinematicsMotionAddition.IFrame[],
): readonly IRaise[] {
  const { staging, reads, steps, schedule: { seconds } } = timed;
  const found: IFound[] = frames.flatMap((frame): readonly IFound[] => {
    const { addition, target } = frame;
    const [, moved]: ReturnType<typeof comparedFrames> = comparedFrames(staging.statements[addition]!, { target });
    const owners: readonly number[] = ownersOfFrame(moved);
    const movers: ReadonlySet<number> = new Set(reads.statements[addition]!.may.map((
      { body },
    ) => body));
    const rigid: IAutoMovieResolvedFrameFixed | null = rigidFrame(moved);
    const { start, end } = statementInterval(staging, seconds, addition);
    return steps.flatMap(({ stretches }, own): readonly IFound[] => {
      const lives = stretches.filter(({ body }) => movers.has(body));
      if (
        lives.length === 0 || !stretches.some(({ body }) => owners.includes(body))
      )
        return [];
      const time: IAutoMovieMotionInterval = {
        start: Math.max(start, Math.min(...lives.map(({ from }) => seconds[from]!))),
        end: Math.min(end, Math.max(...lives.map(({ to }) => seconds[to]!))),
      };
      const joined: ReadonlySet<number> = rigid === null || rigid.body < 0 || time.end < time.start
        ? new Set()
        : joinedLinks(timed, pieces, [rigid], time).bodies;
      return [{
        frame,
        bodies: new Set([...lives.map(({ body }) => body), ...joined]),
        steps: steps.flatMap((other, index) =>
          (index === own || other.stretches.some(({ body, from, to }) =>
            joined.has(body) && overlapInTime({ start: seconds[from]!, end: seconds[to]! }, time))
            ? [index]
            : [])),
      }];
    });
  });

  // What one takes on can join it to another, so this goes on until nothing changes.
  for (let changed: boolean = true; changed;) {
    changed = false;
    for (let i: number = 0; i < found.length; ++i)
      for (let j: number = i + 1; j < found.length; ++j) {
        const [a, b]: readonly [IFound, IFound] = [found[i]!, found[j]!];
        if (
          ![...a.bodies].some((body) => b.bodies.has(body)) ||
          !a.steps.some((
          one,
        ) => b.steps.includes(one))
        )
          continue;
        const all: readonly number[] = [...new Set([...a.steps, ...b.steps])].sort(
          (one, other) => one - other,
        );
        if (all.length === a.steps.length && all.length === b.steps.length)
          continue;
        found[i] = { ...a, steps: all };
        found[j] = { ...b, steps: all };
        changed = true;
      }
  }
  return found;
}

/** One frame with the steps after which it is led. */
interface IRaise {
  readonly frame: AutoMovieKinematicsMotionAddition.IFrame;
  readonly steps: readonly number[];
}

/** The same with the bodies that are led for it. */
interface IFound extends IRaise {
  readonly bodies: ReadonlySet<number>;
}
