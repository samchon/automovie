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
  /** The links behind the loose joints of each member that was asked for one of them. */
  const behind: Map<number, ReadonlySet<number>> = new Map();
  return ({ body, link, loose }) =>
    members.some((member, index) => {
      const { part } = member;
      if (part.body !== body) return false;
      if (link === null) return loose === null || part.loose === loose;
      if (part.loose === null) return true;
      let links: ReadonlySet<number> | undefined = behind.get(index);
      if (links === undefined) {
        const { rig } = releaseJoints({ bodies }, [member]).bodies[body]!;
        links = linksBehind(rig, part.loose);
        behind.set(index, links);
      }
      return links.has(link);
    });
}

type IPart = AutoMoviePhysicsLooseSimulation.IPart;
