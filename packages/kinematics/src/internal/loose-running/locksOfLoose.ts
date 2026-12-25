import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ILooseRequest } from "./ILooseRequest";
import { looseLinks } from "./looseLinks";

/**
 * List the coordinates of loose joints that a statement locks for a known time.
 *
 * A lock that waits for something else to hold is no known time. Such a one is told where the
 * statements are read.
 *
 * @param members The parts that move by themselves in the asked time.
 */
export function locksOfLoose(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  members: readonly ILooseRequest.IMember[],
): readonly AutoMoviePhysicsLooseSimulation.ILock[] {
  function isLoose(body: number, coordinate: number): boolean {
    const { rig } = staging.bodies[body]!;
    return members.some(
      ({ part }) => part.body === body && part.loose !== null && looseLinks(rig, part.loose).includes(rig.coordinates[coordinate]!.link),
    );
  }
  return staging.statements.flatMap(({ statement, coordinates }, number) => {
    if (statement.type !== "lock" || statement.while !== undefined) return [];
    const during = statementInterval(staging, seconds, number);
    return coordinates.flatMap(({ body, coordinates: own }) =>
      [...own].filter((coordinate) => isLoose(body, coordinate)).map(
        (coordinate) => ({ statement: number, body, coordinate, during }),
      ),
    );
  });
}
