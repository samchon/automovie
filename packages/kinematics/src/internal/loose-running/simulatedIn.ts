import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { movesIn } from "../frame-owners/movesIn";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "./ILooseRequest";

/**
 * Tell for each phase which roots a simulation moves, and of which relations it finds the force.
 *
 * Such a relation bears nothing that a balance could count on. What it does to the body on its other
 * side comes back as a load of the run.
 */
export function simulatedIn(
  { staging, schedule: { phases, seconds }, requests }: Pick<ITimed, "staging" | "schedule" | "requests">,
): readonly AutoMovieKinematicsBaseChecking.ILoose[] {
  if (requests.length === 0) return [];
  const all: readonly ILooseRequest.IMember[] = requests.flatMap(
    ({ members }) => members,
  );
  return phases.flatMap(
    (
      { interval, relations },
      phase,
    ): readonly AutoMovieKinematicsBaseChecking.ILoose[] => {
      const members: readonly ILooseRequest.IMember[] = all.filter(
        ({ from, to }) => seconds[from]! <= interval.start && interval.end <= seconds[to]!,
      );
      if (members.length === 0) return [];
      const free: readonly number[] = members.flatMap(
        ({ part }) => (part.loose === null ? [part.body] : []),
      );
      const moves: (part: AutoMoviePhysicsLooseSimulation.IPart) => boolean = movesIn(
        staging,
        members,
      );
      const isMoved = (frame: IAutoMovieResolvedFrame): boolean => {
        if (frame.type === "loose") return true;
        if (frame.type === "fixed")
          return frame.body !== -1 && moves({ body: frame.body, link: frame.link, loose: null });
        return frame.of.some(isMoved) || frame.bodies.some((body) => free.includes(body));
      };
      return [
        {
          phase,
          bodies: Int32Array.from(new Set(free)).sort(),
          relations: relations.filter((relation) =>
            staging.statements[relation]!.frames.slice(0, 2).some(isMoved),
          ),
        },
      ];
    },
  );
}
