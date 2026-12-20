import type { IContactAgent } from "./IContactAgent";
import type { IOverlap } from "./IOverlap";
import { OVERLAP } from "./OVERLAP";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieIntegrateMotionTrajectory,
} from "@automovie/interface";

import { AutoMoviePhysicsCompositionContact as Contact } from "@automovie/physics";
import { finalGoal } from "./finalGoal";
import type { Distance } from "./Distance";
import type { DistanceAt } from "./DistanceAt";
import type { IResult } from "./IResult";
import type { ISeated } from "./ISeated";

/**
 * The arrivals and the contacts of a steered crowd, read at the integration's
 * knots (`steerCrowd`): an agent arrives at the first knot its centre
 * lies within its radius of its destination, and a pair of agents, or an agent
 * and an obstacle, is a contact when the two overlap at two successive knots,
 * reported at the first of them with its depth there.
 *
 * Parameter seated: The agents in the order given, each with its index in the
 * stacked state's canonical order.
 * Parameter obstacleDistances: The obstacle distance readers by knot time.
 * Parameter trajectory: The integrated crowd.
 * Returns: Each agent's arrival (null when it never arrives) and the contacts
 * in knot order.
 */
export function steerCrowdContacts(
  seated: readonly ISeated[],
  obstacleDistances: readonly DistanceAt[],
  trajectory: Pick<IAutoMovieIntegrateMotionTrajectory.ITrajectory, "times" | "at">,
): IResult {
  type ContactKnot = (Map<number, IOverlap> | undefined)[];
  const agents: IContactAgent[] = seated.map(
    ({
      agent,
      slot,
    }: ISeated, index: number): IContactAgent => ({
      index,
      offset: 4 * slot,
      radius: agent.radius,
      destination: finalGoal(agent),
      x: 0,
      z: 0,
    }),
  );
  const n: number = agents.length;
  const sweep: (
    bounds: Float64Array,
    meet: (one: number, other: number) => void,
  ) => void = Contact.prepareSweep(n);
  const bounds: Float64Array = new Float64Array(6 * n);
  const arrival: IAutoMovieCrowdAgent.ITrajectory["arrival"][] =
    agents.map((): null => null);
  const contacts: IAutoMovieCrowdAgent.IContact[] = [];
  let previous: ContactKnot = [];

  for (const time of trajectory.times) {
    const state: readonly number[] = trajectory.at(time).x;
    const distances: readonly Distance[] =
      obstacleDistances.map(
        (read: DistanceAt): Distance =>
          read(time),
      );
    for (const agent of agents) {
      const { index, offset, radius, destination }: IContactAgent = agent;
      agent.x = state[offset]!;
      agent.z = state[offset + 1]!;
      bounds[6 * index] = agent.x - radius;
      bounds[6 * index + 2] = agent.z - radius;
      bounds[6 * index + 3] = agent.x + radius;
      bounds[6 * index + 5] = agent.z + radius;
      if (
        arrival[index] === null &&
        Math.hypot(destination.x - agent.x, destination.z - agent.z) <= radius
      )
        arrival[index] = time;
    }

    const current: ContactKnot = [];
    const confirmed: IAutoMovieCrowdAgent.IContact[] = [];
    function overlap(agent: number, other: number, depth: number): void {
      if (depth <= OVERLAP) return;
      const prior: IOverlap | undefined = previous[agent]?.get(other);
      if (prior?.confirmed === false)
        confirmed.push({
          agent,
          other:
            other < n
              ? { kind: "agent", index: other }
              : { kind: "obstacle", index: other - n },
          time: prior.time,
          depth: prior.depth,
        });
      const found: Map<number, IOverlap> =
        current[agent] ?? (current[agent] = new Map());
      found.set(other, { time, depth, confirmed: prior !== undefined });
    }

    // Pairs whose square bounds meet, from the shared sort-and-sweep broad
    // phase; only the disc test below admits an overlap.
    sweep(bounds, (one: number, other: number): void => {
      const a: IContactAgent = agents[one]!;
      const b: IContactAgent = agents[other]!;
      overlap(
        one,
        other,
        a.radius + b.radius - Math.hypot(b.x - a.x, b.z - a.z),
      );
    });
    for (const a of agents)
      for (const [index, distance] of distances.entries())
        overlap(a.index, n + index, a.radius - distance(a.x, a.z));

    // Confirm at the second knot and report the first knot's value. At each
    // confirmation, restore input agent order and put agents before obstacles.
    confirmed.sort(
      (
        a: IAutoMovieCrowdAgent.IContact,
        b: IAutoMovieCrowdAgent.IContact,
      ): number =>
        a.agent - b.agent ||
        (a.other.index + (a.other.kind === "agent" ? 0 : n)) -
          (b.other.index + (b.other.kind === "agent" ? 0 : n)),
    );
    for (const contact of confirmed) contacts.push(contact);
    previous = current;
  }
  return { arrival, contacts };
}
