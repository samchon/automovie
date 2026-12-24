import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { namedBodies } from "../staged-motion/namedBodies";
import { movingBodies } from "./movingBodies";
import { pushedBodies } from "./pushedBodies";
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
  const here: readonly { readonly one: IAutoMovieResolvedStatement; readonly time: IAutoMovieMotionInterval }[] = statements.flatMap(
    (one) => {
      const time: IAutoMovieMotionInterval | null = statementInterval(
        one,
        schedule,
      );
      return time !== null && time.start <= second && second <= time.end
        ? [{ one, time }]
        : [];
    },
  );
  const joined: readonly (readonly number[])[] = here
    .filter(({ one }): boolean => one.statement.type === "relation")
    .map(({ one }): readonly number[] => endsOf(one).filter((
      other: number,
    ): boolean => !bodies[other]!.fixed));
  // A set is read on while it grows, so all that hangs together is reached.
  const whole: Set<number> = new Set([body]);
  for (const reached of whole)
    for (const ends of joined)
    if (
    ends.includes(reached)
  )
    for (
    const other of
    ends
  )
    whole.add(other);
  return here.some(({ one, time }): boolean => {
    if (time.start !== second && time.end !== second) return false;
    return struckBodies(one, time.start === second).some(
      (struck: number): boolean => whole.has(struck),
    );
  });
}

/** The bodies whose speed an edge of a statement can change at once. */
function struckBodies(
  one: IAutoMovieResolvedStatement,
  begins: boolean,
): readonly number[] {
  switch (one.statement.type) {
    case "relation":
      return endsOf(one);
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

function endsOf({ frames }: IAutoMovieResolvedStatement): readonly number[] {
  return frames.slice(0, 2).flatMap(movingBodies);
}
