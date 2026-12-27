import { activeAt } from "../frame-moving/activeAt";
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
  const naming: readonly number[] = Array.from(reads.bodies[body]!.coordinates[coordinate]!).filter((
    number,
  ) => {
    const { statement, coordinates, rank } = staging.statements[number]!;
    return statement.type !== "relation" &&
      (of === undefined || (rank === null) === (of === "base")) &&
      coordinates.some((use) => use.body === body && use.coordinates.includes(coordinate));
  });
  return (second) =>
    naming.length > 0 &&
      activeAt(staging, schedule.seconds, second).some((
      number,
    ) => naming.includes(number));
}
