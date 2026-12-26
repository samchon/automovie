import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { ISpeedRow } from "./ISpeedRow";

/** The directions of a frame whose rate a wanted speed states, by the name of the speed. */
const DIRECTIONS: Readonly<Record<string, readonly string[]>> = {
  "velocity.linear": ["x", "y", "z"],
  "velocity.angular": ["turnX", "turnY", "turnZ"],
};

/**
 * Whether a row tells where something is at the second and not how it goes on there.
 *
 * A goal of a single second wants a place. What passes it keeps the rate of its movement, unless the
 * goal states a speed. Where a lasting goal states one, that speed says how its frame goes on and not
 * the rate of its held place, so the same directions of the same goal ask nothing beside it.
 *
 * A key wants a value, and its pace says with which rate it is passed. Only a rate that a key at that second
 * states is asked, and a keyed pace asks for the rate of its own way.
 */
export function asksPlaceAlone(
  { props: { staging, seconds, second } }: { readonly props: Pick<IPoseProblem["props"], "staging" | "seconds" | "second"> },
  { statement, part }: Pick<IPoseRow, "statement" | "part">,
  speeds: readonly Pick<ISpeedRow, "speed">[],
): boolean {
  if (statement < 0) return false;
  const { statement: stated, moments, from, to } = staging.statements[statement]!;
  // The first moments of a row of keys are those of its keys, in their order.
  if (stated.type === "keys")
    return stated.pace.type !== "keyed" &&
      !stated.keys.some(({ values }, index) => seconds[moments[index]!] === second && values.some(({ rate }) => rate !== undefined));
  return stated.type === "goal" && (seconds[from] === seconds[to] || (part !== null && speeds.some(({ speed }) =>
    speed.statement === statement && speed.part !== null && DIRECTIONS[speed.part]?.includes(part) === true)));
}
