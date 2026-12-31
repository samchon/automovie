import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { joltedBodies } from "../staged-motion/joltedBodies";
import { stopsBlow } from "../staged-motion/stopsBlow";
import type { IStrike } from "./IStrike";

/** Bodies that can exchange momentum at this second, and the joins in declaration order. */
export function impactGroup(
  timed: Pick<ITimed, "staging" | "schedule" | "touches">,
  strikes: readonly IStrike[],
): { readonly reached: ReadonlySet<number>; readonly held: readonly IHeld[] } {
  const excluded = new Set(strikes.map(({ statement }) => statement));
  const newlyHeld = new Set(timed.touches?.map(({ relation }) => relation));
  const { staging, schedule: { seconds } } = timed;
  const { second } = strikes[0]!;
  const held: readonly IHeld[] = staging.statements.flatMap((
    { statement: { type }, frames },
    statement,
  ) => {
    if (type !== "relation" || excluded.has(statement)) return [];
    const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    const active = start <= second && second < end;
    if (!active) return [];
    // What a touch joins from now on was not joined before.
    if (start === second && newlyHeld.has(statement)) return [];
    const [a, b] = [rigidFrame(frames[0]!), rigidFrame(frames[1]!)];
    if (a === null || b === null) return [];
    const hold: ReturnType<typeof holdOf> = holdOf(staging, statement);
    const names = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.filter((name) => hold[name]?.type !== "open" && hold[name]?.type !== "bounded");
    return names.length === 0 ? [] : [{ statement, a, b, names }];
  });

  const reached = joltedBodies(
    strikes.flatMap(({ a, b }) => [a.body, b.body].filter((body) => body >= 0)),
    held.map(({ a, b }) => [a.body, b.body].filter((body) => body >= 0)),
    (body) => stopsBlow(staging.bodies[body]!),
  );
  return { reached, held };
}

/** A relation that goes on through the impact. */
interface IHeld {
  readonly statement: number;
  readonly a: IAutoMovieResolvedFrameFixed;
  readonly b: IAutoMovieResolvedFrameFixed;
  readonly names: readonly (keyof IAutoMovieDirections)[];
}
