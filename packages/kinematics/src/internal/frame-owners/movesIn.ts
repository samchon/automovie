import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import { releaseJoints } from "../joint-keeping/releaseJoints";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { linksBehind } from "./linksBehind";

/**
 * Tell which parts move by themselves while some members do.
 *
 * Every link of a free body does, and every link behind a loose joint. A whole body does with any
 * of its parts.
 */
export function movesIn(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  members: readonly Pick<ILooseRequest.IMember, "part" | "joints">[],
): (part: IPart) => boolean {
  return ({ body, link, loose }) =>
    members.some((member) => {
      const { part } = member;
      if (part.body !== body) return false;
      if (link === null) return loose === null || part.loose === loose;
      if (part.loose === null) return true;
      const { rig } = releaseJoints({ bodies }, [member]).bodies[body]!;
      return linksBehind(rig, part.loose).has(link);
    });
}

type IPart = AutoMoviePhysicsLooseSimulation.IPart;
