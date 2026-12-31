import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Tell whether goals settle the whole way of a borne root, so that no mass has to find it.
 *
 * The way goes through the poses of these goals. That is so where the root has a stated place at
 * both ends of the time and at each second at which its contacts change, by its start or by a goal that
 * holds it along all three axes. A mass would only lead that place, so its attitude does not matter here.
 *
 * Between two such places the same contacts bear the body, so whether they do is known for each of them by
 * itself. That is judged on the finished movement, and a body that tips over is led by its mass after all. A
 * flight and partners that hold each other need the way of the mass, and behind the last goal nothing is stated.
 *
 * @param interval A time in which nothing else gives the root its place.
 */
export function isRootSettled(
  { staging, schedule, holders }: Pick<ITimed, "staging" | "schedule" | "holders">,
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  const { seconds, phases } = schedule;
  const own = staging.bodies[body]!;
  const placed: readonly IAutoMovieMotionInterval[] = staging.statements.flatMap(
    (one, number) =>
      placesRoot(one, body) ? [statementInterval(staging, seconds, number)] : [],
  );
  const isPlaced = (second: number): boolean => placed.some(
    (one) => one.start <= second && second <= one.end,
  );
  if (!isPlaced(end)) return false;
  if (!isPlaced(start) && !(own.start !== null &&
    seconds[own.from] === start))
    return false;

  const ownersOf = (relation: number): readonly number[] =>
    staging.statements[relation]!.frames.slice(0, 2).flatMap(ownersOfFrame);
  const during: readonly number[] = [...phases.keys()].filter(
    (phase) => phases[phase]!.interval.start < end && start < phases[phase]!.interval.end,
  );
  if (during.length === 0) return false;
  const touching = (phase: number, one: number): readonly number[] =>
    Array.from(phases[phase]!.relations).filter((relation) =>
      ownersOf(relation).includes(one),
    );
  let before: readonly number[] = touching(during[0]!, body);
  return during.every((phase) => {
    const now: readonly number[] = touching(phase, body);
    const isSame: boolean = now.length === before.length && now.every((relation) => before.includes(relation));
    before = now;
    return (isSame || isPlaced(phases[phase]!.interval.start)) &&
      holders.some((held) => held.body === body && held.phase === phase && held.relations.length > 0) &&
      now.every((relation) => ownersOf(relation).every((other) => other === body || staysOut(phase, other)));
  });

  /** Whether another body only bears this one from outside, or only hangs on it. */
  function staysOut(phase: number, other: number): boolean {
    const { fixed, rig } = staging.bodies[other]!;
    return fixed || (!rig.links.some(({ count }) => count > 0) &&
      touching(phase, other).every((relation) => ownersOf(relation).every((
        one,
      ) => one === other || one === body)));
  }
}

/** Whether a goal gives the root of a body its place in the frame of something else. */
function placesRoot(
  { statement, frames }: IAutoMovieResolvedStatement,
  body: number,
): boolean {
  if (statement.type !== "goal" || statement.aim.type !== "frame") return false;
  const own = frames[1]!;
  if (
    own.type !== "fixed" ||
    own.body !== body ||
    own.link !== 0 ||
    ownersOfFrame(frames[0]!).includes(body)
  )
    return false;
  const { hold } = statement.aim;
  // A place that is kept from another moment tells only that both agree, not where they are.
  return (["x", "y", "z"] as const).every(
    (name) => (hold?.[name]?.type ?? "held") === "held",
  );
}
