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
 * Moved unchanged out of `steerCrowd` to keep that file under the
 * repository's 500-line limit.
 * Parameter seated: The agents in the order given, each with its index in the
 * stacked state's canonical order.
 * Parameter obstacles: The obstacles.
 * Parameter trajectory: The integrated crowd.
 * Parameter start: The interval's first second.
 * Parameter end: The interval's last second.
 * Returns: Each agent's arrival (null when it never arrives) and the contacts
 * in knot order.
 */
export function steerCrowdContacts(
  seated: readonly steerCrowdContacts.ISeated[],
  obstacles: readonly IAutoMovieCrowdAgent.IObstacle[],
  trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  start: number,
  end: number,
): steerCrowdContacts.IResult {
  const n: number = seated.length;

  // The crowd and each obstacle's distance reader at every knot.
  const footprints: readonly ((t: number) => IAutoMovieVector3[])[] =
    obstacles.map(steerAutoMovieCrowdGeometry.prepareFootprint);
  const knots: readonly IKnot[] = Array.from(
    { length: trajectory.knots },
    (_: unknown, s: number): IKnot => {
      const time: number = Math.min(end, start + s * trajectory.h);
      return {
        time,
        x: trajectory.at(time).x,
        distances: footprints.map(
          (
            footprint: (t: number) => IAutoMovieVector3[],
          ): ((px: number, pz: number) => number) =>
            steerAutoMovieCrowdGeometry.prepareSignedDistance(
              steerAutoMovieCrowdGeometry.edgesOf(footprint(time)),
            ),
        ),
      };
    },
  );

  // Each agent's destination is its own constant.
  const arrival: IAutoMovieCrowdAgent.ITrajectory["arrival"][] = seated.map(
    ({
      agent,
      slot,
    }: steerCrowdContacts.ISeated): IAutoMovieCrowdAgent.ITrajectory["arrival"] => {
      const destination: IAutoMovieVector3 =
        steerAutoMovieCrowdGeometry.finalGoal(agent);
      const a: number = 4 * slot;
      for (const { time, x } of knots)
        if (
          Math.hypot(destination.x - x[a]!, destination.z - x[a + 1]!) <=
          agent.radius
        )
          return time;
      return null;
    },
  );

  // An overlap read at two successive knots is a contact, reported once at the
  // first of them.
  const contacts: IAutoMovieCrowdAgent.IContact[] = [];
  const touch = (
    s: number,
    depthAt: (knot: IKnot) => number,
    agent: number,
    other: IAutoMovieCrowdAgent.IContact["other"],
  ): void => {
    if (!(depthAt(knots[s]!) > OVERLAP)) return;
    const depth: number = depthAt(knots[s - 1]!);
    if (!(depth > OVERLAP)) return;
    if (s >= 2 && depthAt(knots[s - 2]!) > OVERLAP) return;
    contacts.push({ agent, other, time: knots[s - 1]!.time, depth });
  };
  for (let s: number = 1; s < knots.length; ++s)
    for (let i: number = 0; i < n; ++i) {
      const a: number = 4 * seated[i]!.slot;
      for (let j: number = i + 1; j < n; ++j) {
        const b: number = 4 * seated[j]!.slot;
        touch(
          s,
          ({ x }: IKnot): number =>
            seated[i]!.agent.radius +
            seated[j]!.agent.radius -
            Math.hypot(x[b]! - x[a]!, x[b + 1]! - x[a + 1]!),
          i,
          { kind: "agent", index: j },
        );
      }
      for (let k: number = 0; k < obstacles.length; ++k)
        touch(
          s,
          ({ x, distances }: IKnot): number =>
            seated[i]!.agent.radius - distances[k]!(x[a]!, x[a + 1]!),
          i,
          { kind: "obstacle", index: k },
        );
    }
  return { arrival, contacts };
}

/*
 * The depth, metres, past which two outlines overlap.
 */
const OVERLAP: number = 1e-9;

/*
 * The crowd at one knot.
 */
interface IKnot {
  /*
   * Its second.
   */
  time: number;

  /*
   * The stacked state.
   */
  x: readonly number[];

  /*
   * Each obstacle's signed distance from a point.
   */
  distances: readonly ((px: number, pz: number) => number)[];
}

/*
 * Companion types of steerCrowdContacts.
 */
export namespace steerCrowdContacts {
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
