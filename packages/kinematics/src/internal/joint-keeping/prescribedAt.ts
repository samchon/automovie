import { prepareActivity } from "../frame-moving/prepareActivity";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Tell at which seconds a statement asks for the value of a coordinate itself.
 *
 * There the solve decides between that value and the range. A relation may name a coordinate for the timing of
 * its approach alone, so it does not count.
 *
 * @param of Whether only wishes count or only what no wish asks for, which is a base. Absent, both do.
 */
export function prescribedAt(
  { staging, reads, schedule }: Pick<ITimed, "staging" | "reads" | "schedule">,
  body: number,
  coordinate: number,
  of?: "wish" | "base",
): (second: number) => boolean {
  const naming: Set<number> = new Set();
  for (const number of reads.bodies[body]!.coordinates[coordinate]!) {
    const { statement, coordinates, rank } = staging.statements[number]!;
    if (
      statement.type !== "relation" &&
      (of === undefined || (rank === null) === (of === "base")) &&
      coordinates.some((use) => use.body === body && use.coordinates.includes(coordinate))
    )
      naming.add(number);
  }
  if (naming.size === 0) return () => false;
  const activity = prepareActivity(staging, schedule.seconds);
  return (second) => activity.at(second).some((number) => naming.has(number));
}
