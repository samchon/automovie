import type {
  IAutoMovieCrowdAgent,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { steerAutoMovieCrowdGeometry } from "./steerAutoMovieCrowdGeometry";

/*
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
  seated: readonly steerCrowdContacts.ISeated[],
  obstacleDistances: readonly steerCrowdContacts.DistanceAt[],
  trajectory: Pick<IAutoMovieIntegrateMotionTrajectory.ITrajectory, "times" | "at">,
): steerCrowdContacts.IResult {
  const agents: IAgent[] = seated.map(
    ({
      agent,
      slot,
    }: steerCrowdContacts.ISeated, index: number): IAgent => ({
      index,
      offset: 4 * slot,
      radius: agent.radius,
      destination: steerAutoMovieCrowdGeometry.finalGoal(agent),
      x: 0,
      z: 0,
    }),
  );
  const n: number = agents.length;
  const widest: number = agents.reduce(
    (radius: number, agent: IAgent): number => Math.max(radius, agent.radius),
    0,
  );
  const order: IAgent[] = [...agents];
  const arrival: IAutoMovieCrowdAgent.ITrajectory["arrival"][] =
    agents.map((): null => null);
  const contacts: IAutoMovieCrowdAgent.IContact[] = [];
  let previous: ContactKnot = [];

  for (const time of trajectory.times) {
    const state: readonly number[] = trajectory.at(time).x;
    const distances: readonly steerCrowdContacts.Distance[] =
      obstacleDistances.map(
        (read: steerCrowdContacts.DistanceAt): steerCrowdContacts.Distance =>
          read(time),
      );
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (const agent of agents) {
      const { index, offset, radius, destination }: IAgent = agent;
      agent.x = state[offset]!;
      agent.z = state[offset + 1]!;
      minX = Math.min(minX, agent.x);
      maxX = Math.max(maxX, agent.x);
      minZ = Math.min(minZ, agent.z);
      maxZ = Math.max(maxZ, agent.z);
      if (
        arrival[index] === null &&
        Math.hypot(destination.x - agent.x, destination.z - agent.z) <= radius
      )
        arrival[index] = time;
    }

    const current: ContactKnot = [];
    const confirmed: IAutoMovieCrowdAgent.IContact[] = [];
    function overlap(agent: number, other: number, depth: number): void {
      if (!(depth > OVERLAP)) return;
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

    // Sweep on the axis of largest spread, as in FCL's SSaP broad phase. A
    // centre farther than the sum with the widest radius cannot overlap this
    // disc or any later candidate. Both axes bound the remaining exact reads.
    // https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/broadphase/broadphase_SSaP-inl.h#L451-L486
    const spanX: number = maxX - minX;
    const spanZ: number = maxZ - minZ;
    const axis: "x" | "z" = spanZ > spanX ? "z" : "x";
    const ordered: boolean = Number.isFinite(axis === "x" ? spanX : spanZ);
    if (ordered)
      order.sort(
        (a: IAgent, b: IAgent): number =>
          a[axis] - b[axis] || a.index - b.index,
      );
    for (const [i, a] of order.entries()) {
      const reach: number = a.radius + widest;
      for (let j: number = i + 1; j < n; ++j) {
        const b: IAgent = order[j]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        if (ordered && (axis === "x" ? dx : dz) > reach) break;
        const radius: number = a.radius + b.radius;
        if (Math.abs(dx) > radius || Math.abs(dz) > radius) continue;
        overlap(
          Math.min(a.index, b.index),
          Math.max(a.index, b.index),
          radius - Math.hypot(dx, dz),
        );
      }
      for (const [index, distance] of distances.entries())
        overlap(a.index, n + index, a.radius - distance(a.x, a.z));
    }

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

/*
 * The depth, metres, past which two outlines overlap.
 */
const OVERLAP: number = 1e-9;

/*
 * One agent's fixed steering data and its position at the current knot.
 */
interface IAgent {
  index: number;
  offset: number;
  radius: number;
  destination: IAutoMovieVector3;
  x: number;
  z: number;
}

/* Consecutive overlap state, indexed by agent and the other agent or obstacle. */
type ContactKnot = (Map<number, IOverlap> | undefined)[];

interface IOverlap {
  time: number;
  depth: number;
  confirmed: boolean;
}

/*
 * Companion types of steerCrowdContacts.
 */
export namespace steerCrowdContacts {
  export type Distance = (px: number, pz: number) => number;
  export type DistanceAt = (t: number) => Distance;

  /*
   * An agent with its index in the stacked state's canonical order.
   */
  export interface ISeated {
    agent: steerAutoMovieCrowdGeometry.IAgent;
    slot: number;
  }

  /*
   * The pass's readings.
   */
  export interface IResult {
    /*
     * Each given agent's first arrival, seconds; null when it never arrives.
     */
    arrival: IAutoMovieCrowdAgent.ITrajectory["arrival"][];

    /*
     * The contacts, in the order they are confirmed.
     */
    contacts: IAutoMovieCrowdAgent.IContact[];
  }
}
