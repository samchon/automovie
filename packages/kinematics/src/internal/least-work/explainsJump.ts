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
 * Tell whether anything that is stated for a second can change the speed of a body at once.
 *
 * Two bodies that meet or part, a blow and a change of a body can. What strikes one body goes on
 * through every contact and hold of that second, so whatever hangs together with it counts too.
 * Through what stands fixed nothing goes on.
 */
export function explainsJump(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  body: number,
  second: number,
): boolean {
  const { bodies, statements } = staging;
  const joined: (readonly number[])[] = [];
  const struck: Set<number> = new Set();
  for (const one of statements) {
    const time: IAutoMovieMotionInterval | null = statementInterval(one, schedule);
    if (time === null || second < time.start || time.end < second) continue;
    if (one.statement.type === "relation")
      joined.push(relationEnds(one).filter((other) => !bodies[other]!.fixed));
    if (time.start === second || time.end === second)
      for (const other of struckBodies(one, time.start === second)) struck.add(other);
  }
  if (struck.size === 0) return false;
  // A set is read on while it grows, so all that hangs together is reached.
  const whole: Set<number> = new Set([body]);
  for (const reached of whole) {
    if (struck.has(reached)) return true;
    for (const ends of joined)
      if (ends.includes(reached)) for (const other of ends) whole.add(other);
  }
  return false;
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
