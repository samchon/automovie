import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { strikesOf } from "./strikesOf";

/**
 * List the two bodies of each impact at a second that no relation brings about.
 *
 * Two bodies that a relation holds together there come to one speed by that relation. Any others part
 * again, so each comes with the speed of its own movement.
 *
 * @param active Numbers of the statements that are in force at the second.
 */
export function blowsAt(
  timed: Pick<ITimed, "staging" | "holders" | "schedule" | "requests" | "touches">,
  active: readonly number[],
  second: number,
): readonly (readonly [number, number])[] {
  const { statements } = timed.staging;
  const blows: readonly (readonly [number, number])[] = active
    .filter((number) => statements[number]!.statement.type !== "relation")
    .flatMap((number) => strikesOf(timed, number))
    .filter((strike) => strike.second === second)
    .map(({ a, b }) => [a.body, b.body]);
  if (blows.length === 0) return blows;
  const joined: readonly (readonly (number | undefined)[])[] = active
    .map((number) => statements[number]!)
    .filter(({ statement }) => statement.type === "relation")
    .map(({ frames }) => frames.slice(0, 2).map((frame) => rigidFrame(frame)?.body));
  return blows.filter((pair) => !joined.some((ends) => pair.every((body) => ends.includes(body))));
}
