import type { ITimed } from "../leg-solving/ITimed";

/** The seconds over which the base that begins at a second takes over, or 0. */
export function rampAt(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  body: number,
  second: number,
): number {
  return Math.max(
    0,
    ...staging.statements.flatMap(({ statement, bodies, from, moments }) => {
      if (
        statement.type !== "base" || bodies[0] !== body || seconds[from] !== second
      )
        return [];
      const { ramp = 0 } = statement;
      if (typeof ramp === "number") return [ramp];
      // Its moment stands behind all others that the base names. One that never comes has no second.
      const over: number = seconds[moments.at(-1)!]!;
      return [over >= second ? over - second : Infinity];
    }),
  );
}
