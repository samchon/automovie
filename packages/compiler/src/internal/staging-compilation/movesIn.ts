import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { ILooseRequest } from "./ILooseRequest";
import { linksBehind } from "./linksBehind";

/**
 * Tell which parts move by themselves while some members do.
 *
 * Every link of a free body does, and every link behind a loose joint. A whole body does with any
 * of its parts.
 */
export function movesIn(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  members: readonly Pick<ILooseRequest.IMember, "part">[],
): (part: IPart) => boolean {
  return ({ body, link, loose }) =>
    members.some(({ part }) => {
      if (part.body !== body) return false;
      if (link === null) return loose === null || part.loose === loose;
      return part.loose === null || linksBehind(bodies[body]!.rig, part.loose).has(link);
    });
}

type IPart = AutoMoviePhysicsLooseSimulation.IPart;
