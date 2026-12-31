import type { IAutoMovieEnvironmentPassage, IAutoMovieRigidTransform } from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";
import { environmentFaults } from "./environmentFaults";

/**
 * Find the frames between which a passage runs. An end that is missing or leads nowhere is
 * told at its own field, and one such end does not hide the other.
 *
 * @param anchor The frame at a path, or a throw where there is none.
 */
export function passageEnds(
  id: string,
  { from, to }: Pick<IAutoMovieEnvironmentPassage, "from" | "to">,
  anchor: (path: IAutoMovieEnvironmentPassage["from"]) => IAutoMovieRigidTransform,
): readonly [start: IAutoMovieRigidTransform, end: IAutoMovieRigidTransform] {
  const faults: EnvironmentFault[] = [];
  const start = read("from", from);
  const end = read("to", to);
  if (start && end) return [start, end];
  throw new AggregateError(faults, "Cannot resolve the passage endpoints.");

  function read(
    side: "from" | "to",
    path: IAutoMovieEnvironmentPassage["from"],
  ): IAutoMovieRigidTransform | undefined {
    try {
      return anchor(path);
    } catch (error) {
      faults.push(...environmentFaults(error, ["entries", id, "content", side]));
      return undefined;
    }
  }
}
