import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { joltedBodies } from "../staged-motion/joltedBodies";
import { namedBodies } from "../staged-motion/namedBodies";
import { stopsBlow } from "../staged-motion/stopsBlow";
import { pushedBodies } from "./pushedBodies";
import { relationEnds } from "./relationEnds";
import { statementInterval } from "./statementInterval";

/**
 * Tell for any second the bodies whose speed something that is stated for it can change at once.
 *
 * Two bodies that meet or part, a blow and a change of a body can. Only a blow goes on to what hangs
 * together with its bodies, by `joltedBodies`. Every coordinate of every body asks, so the bodies of a
 * second are worked out once. Where a movement brings blows of its own, that second is worked out with them.
 */
export function prepareJumpReasons(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
): (
  second: number,
  blows?: AutoMovieKinematicsBaseChecking.IProps["blows"],
) => ReadonlySet<number> {
  const { bodies, statements } = staging;
  const timed: readonly ITimed[] = statements.flatMap((one) => {
    const time: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    return time === null ? [] : [{ one, time }];
  });
  const edges: ReadonlySet<number> = new Set(
    timed.flatMap(({ time }) => [time.start, time.end]),
  );
  const known: Map<number, ReadonlySet<number>> = new Map();
  const none: ReadonlySet<number> = new Set();
  return (second, blows = []) => {
    const hit: readonly number[] = blows.flatMap((one) => (one.second === second
      ? one.bodies
      : []));
    if (hit.length > 0) return strike(second, hit);
    // Whatever else strikes does it at an edge of its time.
    if (!edges.has(second)) return none;
    let struck: ReadonlySet<number> | undefined = known.get(second);
    if (struck === undefined) {
      struck = strike(second, []);
      known.set(second, struck);
    }
    return struck;
  };

  function strike(second: number, hit: readonly number[]): ReadonlySet<number> {
    const joined: (readonly number[])[] = [];
    const met: number[] = [];
    const struck: number[] = [...hit];
    for (const { one, time } of timed) {
      if (second < time.start || time.end < second) continue;
      if (one.statement.type === "relation") joined.push(relationEnds(one));
      for (
        const [edge, begins] of
        [[time.start, true], [time.end, false]] as const
      )
        if (edge === second)
          (isBlow(one, begins) ? struck : met).push(...jumpingBodies(one, begins));
    }
    return new Set([
      ...met,
      ...joltedBodies(struck, joined, (body) => stopsBlow(bodies[body]!)),
    ]);
  }
}

/** Whether an edge of a statement gives momentum: a push, or a contact that states the speed of its touch or release. */
function isBlow(
  { statement }: IAutoMovieResolvedStatement,
  begins: boolean,
): boolean {
  if (statement.type === "influence")
    return begins &&
    statement.law.type === "impulse";
  return statement.type === "relation" &&
    ((begins ? statement.begin : statement.end)?.speed ??
    0) > 0;
}

/** A statement and when it holds. */
interface ITimed {
  readonly one: IAutoMovieResolvedStatement;
  readonly time: IAutoMovieMotionInterval;
}

/** The bodies whose speed an edge of a statement can change at once. */
function jumpingBodies(
  one: IAutoMovieResolvedStatement,
  begins: boolean,
): readonly number[] {
  switch (one.statement.type) {
    case "relation":
      return relationEnds(one);
    case "influence":
      return begins && one.statement.law.type === "impulse"
        ? pushedBodies(one)
        : [];
    case "cut":
    case "lock":
    case "release":
    case "replace":
    case "shape":
      return Array.from(namedBodies(one));
    case "addition":
    case "base":
    case "condition":
    case "coupling":
    case "goal":
    case "instant":
    case "keys":
    case "manner":
    case "meeting":
    case "path":
      return [];
  }
}
