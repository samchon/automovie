import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { namedBodies } from "../staged-motion/namedBodies";
import { pushedBodies } from "./pushedBodies";
import { relationEnds } from "./relationEnds";
import { statementInterval } from "./statementInterval";

/**
 * Tell for any second the bodies whose speed something that is stated for it can change at once.
 *
 * Two bodies that meet or part, a blow and a change of a body can. What strikes one body goes on
 * through every contact and hold of that second, so whatever hangs together with it counts too.
 * Through what stands fixed nothing goes on. Every coordinate of every body asks, so the bodies of
 * a second are worked out once.
 */
export function prepareJumpReasons(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
): (second: number) => ReadonlySet<number> {
  const { bodies, statements } = staging;
  const timed: readonly ITimed[] = statements.flatMap((one) => {
    const time: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    return time === null ? [] : [{ one, time }];
  });
  const edges: ReadonlySet<number> = new Set(timed.flatMap(({ time }) => [time.start, time.end]));
  const known: Map<number, ReadonlySet<number>> = new Map();
  const none: ReadonlySet<number> = new Set();
  return (second) => {
    // Whatever strikes does it at an edge of its time.
    if (!edges.has(second)) return none;
    let struck: ReadonlySet<number> | undefined = known.get(second);
    if (struck === undefined) {
      struck = strike(second);
      known.set(second, struck);
    }
    return struck;
  };

  function strike(second: number): ReadonlySet<number> {
    const joined: (readonly number[])[] = [];
    const struck: Set<number> = new Set();
    for (const { one, time } of timed) {
      if (second < time.start || time.end < second) continue;
      if (one.statement.type === "relation")
        joined.push(relationEnds(one).filter((body) => !bodies[body]!.fixed));
      if (time.start === second || time.end === second)
        for (const body of struckBodies(one, time.start === second)) struck.add(body);
    }
    // A set is read on while it grows, so all that hangs together is reached.
    for (const reached of struck)
      for (const ends of joined)
        if (ends.includes(reached)) for (const body of ends) struck.add(body);
    return struck;
  }
}

/** A statement and when it holds. */
interface ITimed {
  readonly one: IAutoMovieResolvedStatement;
  readonly time: IAutoMovieMotionInterval;
}

/** The bodies whose speed an edge of a statement can change at once. */
function struckBodies(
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
