import { statedBy } from "../joint-keeping/statedBy";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Seconds over which a new base takes over a freedom, or 0 for an immediate handoff.
 * A continuing base has no handoff and returns `null`.
 */
export function rampAt(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  body: number,
  freedom: "root" | number,
  second: number,
): number | null {
  let duration: number | null = null;
  for (
    const [index, { statement, bodies, from, to, moments }] of
    staging.statements.entries()
  ) {
    if (
      statement.type !== "base" || bodies[0] !== body || seconds[from] !== second ||
      seconds[to]! <= second || !statedBy(staging, [index])(body, freedom)
    )
      continue;
    const { ramp = 0 } = statement;
    if (typeof ramp === "number") {
      duration = Math.max(duration ?? 0, ramp);
      continue;
    }
    // The last moment of a base with a named ramp ends the handoff.
    const end: number = seconds[moments.at(-1)!]!;
    duration = Math.max(duration ?? 0, end >= second ? end - second : Infinity);
  }
  return duration;
}
