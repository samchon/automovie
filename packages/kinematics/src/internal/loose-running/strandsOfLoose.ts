import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { writeSize } from "../curve-writing/writeSize";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { WORLD } from "../frame-moving/WORLD";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { movesFrame } from "../frame-owners/movesFrame";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { addressKey } from "../staging-reading/addressKey";
import type { endsOfLoose } from "./endsOfLoose";

/**
 * Write the ties that cannot be stretched and that reach something loose, each as a bound on the length of its
 * way, with the key of its statement.
 *
 * Any other tie is a force, which `readLaws` writes.
 *
 * @param props.moves Whether a part moves by itself.
 * @param props.ends Writes the ends.
 * @param props.tell Takes the findings, each at its statement.
 */
export function strandsOfLoose(props: {
  readonly timed: ITimed;
  readonly interval: IAutoMovieMotionInterval;
  readonly moves: (part: IPart) => boolean;
  readonly ends: Pick<ReturnType<typeof endsOfLoose>, "write">;
  readonly tell: IPasses["tell"];
}): readonly { readonly key: string; readonly strand: IStrand }[] {
  const { timed: { staging, schedule: { seconds } }, interval, moves, ends, tell } = props;
  return staging.statements.flatMap((resolved, statement) => {
    const { statement: influence, address, frames } = resolved;
    if (
      influence.type !== "influence" || influence.law.type !== "tie" || influence.law.stretch !== null
    )
      return [];
    if (!frames.some((frame) => movesFrame(staging, frame, moves))) return [];
    const { law } = influence;
    const whole: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    const during: IAutoMovieMotionInterval | null = whole.start <= whole.end ? lifeOfFrames(staging, seconds, frames, whole) : null;
    // `measureStruts` tells of a tie whose bodies do not exist together.
    if (
      during === null || during.end < interval.start || interval.end < during.start
    )
      return [];
    if (
      interval.start < interval.end && (during.end === interval.start || during.start === interval.end || during.start === during.end)
    )
      return [];

    const length: IAutoMovieStagedCurve | null = writeSize(seconds, resolved, law.length, { start: Math.max(during.start, interval.start), end: Math.min(during.end, interval.end) });
    if (length === null) {
      tell(placeFinding(staging, statement, stagingFinding({
        kind: "missing", segments: ["law", "length"], value: null, expected: "A key at a moment that comes",
        reason: "No key of this number has a second, so nothing states it. The influence is left out.",
        fix: "State a key at a moment that happens, or a plain number.",
      })));
      return [];
    }
    const written: readonly IEnd[] = frames.flatMap((
      frame,
      index,
    ): readonly IEnd[] => {
      const end: IEnd | null = ends.write(statement, ["law", ...(index === 0 ? ["a"] : index === 1 ? ["b"] : ["over", index - 2])], frame, WORLD.at);
      return end === null ? [] : [end];
    });
    // What is missing is told.
    if (written.length < frames.length) return [];
    const [a, b, ...over] = written as readonly [IEnd, IEnd, ...IEnd[]];
    return [{ key: addressKey(address), strand: { statement, during, a, b, over, length, breaks: law.breaks ?? null } }];
  });
}
type IEnd = AutoMoviePhysicsLooseSimulation.IEnd;
type IPart = AutoMoviePhysicsLooseSimulation.IPart;

type IStrand = AutoMoviePhysicsLooseSimulation.IStrand;
