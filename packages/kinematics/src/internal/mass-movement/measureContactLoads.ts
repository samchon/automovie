import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactLoad } from "./IContactLoad";
import type { ISupportQuestion } from "./ISupportQuestion";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureMassLoads } from "./measureMassLoads";
import { refuseMass } from "./refuseMass";

/**
 * Tell the force of each contact in world axes for a load that they are known to bear.
 *
 * Whether they bear it is asked before, since the planes that share a load bound a friction more loosely.
 *
 * @param reserve How far the load lies inside of what they bear, metres, which only a refusal names.
 * @param flat Whether the flat outline answered this same question, when already checked.
 */
export function measureContactLoads(
  { frame, asked, centre, line, question, origin }: ISupportQuestion,
  service: string,
  reserve: number,
  flat?: boolean,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassSupport.ILoad[]> {
  const { contacts, force, twist, near } = question;
  // A single level contact that bears the vertical load and its turn has no share to solve.
  // Its pressure point is the line on the plane.
  const loads: readonly IContactLoad[] | "undecided" | undefined =
    contacts.length === 1 && twist !== 0 && force.x === 0 && force.z === 0 && force.y > 0 &&
    (flat ?? measureFlatSupport(question))
      ? [
          {
            force,
            point: { x: line.x, y: contacts[0]!.corners[0]!.y, z: line.z },
            moment: { x: 0, y: twist, z: 0 },
          },
        ]
      : measureMassLoads(contacts, asked, centre, near, true, question.tolerance);
  if (loads === undefined || loads === "undecided")
    return refuseMass(service, "undecided", reserve, "The force of each contact", "The contacts can bear the motion, but the search for their forces ended without an answer.", "Ask without `loads`, or move the centre of mass away from the border of the support.");
  return {
    success: true,
    value: loads.map(({ force: push, point, moment }) => ({
      force: frame.leave(push),
      point: AutoMovieGeometryVector3.add(origin, frame.leave(point)),
      moment: frame.leave(moment),
    })),
  };
}
