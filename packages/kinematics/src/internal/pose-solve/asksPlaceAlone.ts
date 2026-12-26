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
 */
export function asksPlaceAlone(
  { props: { staging, seconds } }: Pick<IPoseProblem, "props">,
  { statement, part }: Pick<IPoseRow, "statement" | "part">,
  speeds: readonly Pick<ISpeedRow, "speed">[],
): boolean {
  if (statement < 0) return false;
  const { statement: { type }, from, to } = staging.statements[statement]!;
  return type === "goal" && (seconds[from] === seconds[to] || (part !== null && speeds.some(({ speed }) =>
    speed.statement === statement && speed.part !== null && DIRECTIONS[speed.part]?.includes(part) === true)));
}
