import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieMotionInterval, IAutoMovieResolvedFrameFixed } from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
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
    const names = Reading.DIRECTION_NAMES.filter((name) => hold[name]?.type !== "open" && hold[name]?.type !== "bounded");
    return [{ statement, a, b, names }];
  });

  const edges = new Map<number, number[]>();
  function connect(body: number, other: number): void {
    if (body === -1 || other === -1 || staging.bodies[body]!.fixed) return;
    const neighbors = edges.get(body);
    if (neighbors) neighbors.push(other);
    else edges.set(body, [other]);
  }
  for (const { a, b } of held) {
    connect(a.body, b.body);
    connect(b.body, a.body);
  }
  const reached = new Set<number>();
  for (const { a, b } of strikes) {
    if (a.body !== -1) reached.add(a.body);
    if (b.body !== -1) reached.add(b.body);
  }
  // A fixed support takes a push without passing it to the next body.
  for (const body of reached)
    for (const other of edges.get(body) ?? []) reached.add(other);
  return { reached, held };
}

/** A relation that goes on through the impact. */
interface IHeld {
  readonly statement: number;
  readonly a: IAutoMovieResolvedFrameFixed;
  readonly b: IAutoMovieResolvedFrameFixed;
  readonly names: readonly (keyof IAutoMovieDirections)[];
}
