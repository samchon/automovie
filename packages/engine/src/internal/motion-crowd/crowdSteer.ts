import type { IAutoMovieSteerCrowd, IAutoMovieCrowdAgent, IAutoMovieVector3, IAutoMovieIntegrateMotionTrajectory, IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import { prepareSteerCrowdContact } from "../crowd-motion/prepareSteerCrowdContact";
import { steerCrowdContacts } from "../crowd-motion/steerCrowdContacts";
import type { IAgent as ISteerAutoMovieCrowdGeometryAgent } from "../crowd-motion/steer-auto-movie-crowd-geometry/IAgent";
import { planAgent as steerAutoMovieCrowdGeometryPlanAgent } from "../crowd-motion/steer-auto-movie-crowd-geometry/planAgent";
import type { ISteerCrowdContactLaw as IPrepareSteerCrowdContactSteerCrowdContactLaw } from "../crowd-motion/prepare-steer-crowd-contact/ISteerCrowdContactLaw";
import { compare as steerAutoMovieCrowdGeometryCompare } from "../crowd-motion/steer-auto-movie-crowd-geometry/compare";
import type { IPath as ISteerAutoMovieCrowdGeometryPath } from "../crowd-motion/steer-auto-movie-crowd-geometry/IPath";
import { pathOf as steerAutoMovieCrowdGeometryPathOf } from "../crowd-motion/steer-auto-movie-crowd-geometry/pathOf";
import { prepareFollow as steerAutoMovieCrowdGeometryPrepareFollow } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareFollow";
import { prepareCapacity } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareCapacity";
import { prepareDiscs as steerAutoMovieCrowdGeometryPrepareDiscs } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareDiscs";
import { prepareChange as steerAutoMovieCrowdGeometryPrepareChange } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareChange";
import type { Query as SteerCrowdNeighboursQuery } from "../crowd-motion/steer-crowd-neighbours/Query";
import { prepareSteerCrowdNeighbours } from "../crowd-motion/steer-crowd-neighbours/prepareSteerCrowdNeighbours";
import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "../crowd-motion/steer-auto-movie-crowd-geometry/IHit";
import type { IObstacle as ISteerAutoMovieCrowdGeometryObstacle } from "../crowd-motion/steer-auto-movie-crowd-geometry/IObstacle";
import { prepareObstacle as steerAutoMovieCrowdGeometryPrepareObstacle } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareObstacle";
import type { IEdge as ISteerAutoMovieCrowdGeometryEdge } from "../crowd-motion/steer-auto-movie-crowd-geometry/IEdge";
import { edgesOf as steerAutoMovieCrowdGeometryEdgesOf } from "../crowd-motion/steer-auto-movie-crowd-geometry/edgesOf";
import { prepareSignedDistance } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareSignedDistance";
import { preparePolygon as steerAutoMovieCrowdGeometryPreparePolygon } from "../crowd-motion/steer-auto-movie-crowd-geometry/preparePolygon";
import { prepareFootprint } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareFootprint";
import { prepareVelocity } from "../crowd-motion/steer-auto-movie-crowd-geometry/prepareVelocity";
import type { Distance as SteerCrowdContactsDistance } from "../crowd-motion/steer-crowd-contacts/Distance";
import type { IFollowResult as ISteerAutoMovieCrowdGeometryFollowResult } from "../crowd-motion/steer-auto-movie-crowd-geometry/IFollowResult";
import type { IChange as ISteerAutoMovieCrowdGeometryChange } from "../crowd-motion/steer-auto-movie-crowd-geometry/IChange";
import type { ISeated as ISteerCrowdContactsSeated } from "../crowd-motion/steer-crowd-contacts/ISeated";
import type { IResult as ISteerCrowdContactsResult } from "../crowd-motion/steer-crowd-contacts/IResult";

import { AutoMovieEngineMotionCrowd } from "../../motion/AutoMovieEngineMotionCrowd";
import type { IWalker } from "./IWalker";
import type { IMeeting } from "./IMeeting";
import type { IPush } from "./IPush";
import { preparePush } from "./preparePush";
import type { IPlaced } from "./IPlaced";
import type { IObstacleReader } from "./IObstacleReader";
import type { ISteerCrowdTrajectory } from "./ISteerCrowdTrajectory";
import { prepareAt } from "./prepareAt";

/**
 * Plan trajectories for a crowd while agents anticipate nearby agents and
 * obstacles.
 */
export function crowdSteer(
  props: IAutoMovieSteerCrowd.IProps,
): IAutoMovieSteerCrowd.IResult {
  const tau: number = props.law?.relaxation ?? AutoMovieEngineMotionCrowd.RELAXATION;
  const t0: number = props.law?.horizon ?? AutoMovieEngineMotionCrowd.HORIZON;
  const h: number =
    props.step ??
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
  const agents: ISteerAutoMovieCrowdGeometryAgent[] = props.agents.map(
    (
      a: IAutoMovieCrowdAgent,
      i: number,
    ): ISteerAutoMovieCrowdGeometryAgent => {
      const admit = (name: string, value: number): void => {
        if (value <= 0)
          throw new Error(
            `steerAutoMovieCrowd: agent ${i}'s ${name} ${value} is not positive`,
          );
      };
      admit("radius", a.radius);
      admit("speed", a.speed);
      return steerAutoMovieCrowdGeometryPlanAgent(a, i);
    },
  );
  const obstacles: readonly IAutoMovieCrowdAgent.IObstacle[] =
    props.obstacles ?? [];
  const n: number = agents.length;
  if (n === 0) return { trajectories: [], contacts: [] };

  const settings: IAutoMovieSteerCrowd.IPanic | undefined = props.panic;
  const contactStart: number = settings?.start ?? props.start;
  const contact: IPrepareSteerCrowdContactSteerCrowdContactLaw | undefined =
    settings !== undefined && contactStart < props.end
      ? prepareSteerCrowdContact(settings)
      : undefined;
  const contactSpeed: number | undefined = contact?.speed;
  const firstSpeed: number | undefined =
    contactStart <= props.start ? contactSpeed : undefined;

  // The canonical order: by each agent's own data, so the order given changes nothing.
  const order: number[] = agents
    .map((_: IAutoMovieCrowdAgent, i: number): number => i)
    .sort(
      (a: number, b: number): number =>
        steerAutoMovieCrowdGeometryCompare(agents[a]!, agents[b]!) || a - b,
    );
  // Each agent in canonical order with the readers its own constants fix.
  const radii: readonly number[] = order.map(
    (i: number): number => agents[i]!.radius,
  );
  const walkers: readonly IWalker[] = order.map((i: number): IWalker => {
    const agent: ISteerAutoMovieCrowdGeometryAgent = agents[i]!;
    const { radius, speed }: ISteerAutoMovieCrowdGeometryAgent = agent;
    const top: number = agent.maximum ?? AutoMovieEngineMotionCrowd.MAXIMUM * speed;
    const path: ISteerAutoMovieCrowdGeometryPath =
      steerAutoMovieCrowdGeometryPathOf(agent);
    const followSpeed: number = firstSpeed ?? speed;
    const follow: IWalker["follow"] = steerAutoMovieCrowdGeometryPrepareFollow(
      path,
      followSpeed,
      tau,
      AutoMovieEngineMotionCrowd.LOOKAHEAD,
      AutoMovieEngineMotionCrowd.ARRIVAL,
    );
    return {
      radius,
      speed,
      start: agent.start,
      herding: agent.herding ?? 0,
      top,
      follow,
      contactFollow:
        contactSpeed === undefined || contactSpeed === followSpeed
          ? follow
          : steerAutoMovieCrowdGeometryPrepareFollow(
              path,
              contactSpeed,
              tau,
              AutoMovieEngineMotionCrowd.LOOKAHEAD,
              AutoMovieEngineMotionCrowd.ARRIVAL,
            ),
      capacity: prepareCapacity(top),
      cap: steerAutoMovieCrowdGeometryPrepareDiscs(radius),
    };
  });

  // Pairs with the same summed radius share both laws, once they meet the horizon cut.
  const meetings: Map<number, IMeeting> = new Map();
  function meetingOf(radius: number): IMeeting {
    const found: IMeeting | undefined = meetings.get(radius);
    if (found !== undefined) return found;
    const meeting: IMeeting = {
      discs: steerAutoMovieCrowdGeometryPrepareDiscs(radius),
      change: steerAutoMovieCrowdGeometryPrepareChange(radius, t0, h),
    };
    meetings.set(radius, meeting);
    return meeting;
  }

  // The widest radius, for the neighbour cut.
  const widest: number = Math.max(...radii);
  const neighbours: (
    x: readonly number[],
    cell: number,
  ) => SteerCrowdNeighboursQuery = prepareSteerCrowdNeighbours(
    n,
  );
  const pushed: (
    hit: ISteerAutoMovieCrowdGeometryHit | null,
  ) => IPush | null = preparePush(t0);
  const prepareObstacle: (
    corners: readonly IAutoMovieVector3[],
  ) => ISteerAutoMovieCrowdGeometryObstacle =
    steerAutoMovieCrowdGeometryPrepareObstacle(t0, h);
  function placeObstacle(
    corners: readonly IAutoMovieVector3[],
    velocity: IAutoMovieVector3,
    deferLine: boolean = false,
  ): IPlaced {
    const edges: readonly ISteerAutoMovieCrowdGeometryEdge[] =
      steerAutoMovieCrowdGeometryEdgesOf(corners);
    const distance: IPlaced["distance"] =
      prepareSignedDistance(edges);
    const polygon: IPlaced["polygon"] =
      steerAutoMovieCrowdGeometryPreparePolygon(edges);
    // Only moving placements own their corners beyond this call.
    if (!deferLine)
      return { velocity, distance, polygon, line: prepareObstacle(corners) };
    let line: ISteerAutoMovieCrowdGeometryObstacle | undefined;
    return {
      velocity,
      distance,
      polygon,
      get line(): ISteerAutoMovieCrowdGeometryObstacle {
        return (line ??= prepareObstacle(corners));
      },
    };
  }
  const obstacleReaders: readonly IObstacleReader[] = obstacles.map(
    (obstacle: IAutoMovieCrowdAgent.IObstacle): IObstacleReader => {
      if (obstacle.motion === undefined) {
        const placed: IPlaced = placeObstacle(obstacle.footprint, {
          x: 0,
          y: 0,
          z: 0,
        });
        return { place: () => placed, distanceAt: () => placed.distance };
      }
      const footprint = prepareFootprint(obstacle);
      const velocity = prepareVelocity(obstacle);
      return {
        place: (t: number): IPlaced =>
          placeObstacle(footprint(t), velocity(t), true),
        distanceAt: (t: number): SteerCrowdContactsDistance =>
          prepareSignedDistance(
            steerAutoMovieCrowdGeometryEdgesOf(footprint(t)),
          ),
      };
    },
  );
  const obstacleDistances = obstacleReaders.map(
    ({ distanceAt }) => distanceAt,
  );

  // The right-hand side over the stacked state [x, z, vx, vz] per agent in canonical order.
  function rate(
    t: number,
    x: readonly number[],
    law: IPrepareSteerCrowdContactSteerCrowdContactLaw | undefined,
  ): IAutoMovieIntegrateMotionTrajectory.IRate {
    // The neighbour cut. Two discs whose gap `d - R` exceeds `|v_k - v_j| t0`
    // cannot touch within the horizon at their current velocities, since their
    // gap shrinks no faster than their relative speed: their power-law term is
    // zero by the cut above, and their half-plane is dropped with it. The
    // relative speed is at most `2 v_max`.
    // A query reaches the farthest such pair and the herding neighbourhood,
    // so the uniform grid's cell is the largest reach any agent has.
    const speeds: readonly number[] = walkers.map(
      (_: IWalker, j: number): number =>
        Math.hypot(x[4 * j + 2]!, x[4 * j + 3]!),
    );
    const fastest: number = speeds.reduce(
      (most: number, speed: number): number => Math.max(most, speed),
      0,
    );
    const near: SteerCrowdNeighboursQuery = neighbours(
      x,
      Math.max(AutoMovieEngineMotionCrowd.NEIGHBOURHOOD, 2 * (widest + fastest * t0)),
    );
    const dx: number[] = new Array<number>(4 * n).fill(0);
    const placed: readonly IPlaced[] = obstacleReaders.map(
      ({ place }: IObstacleReader): IPlaced => place(t),
    );
    const acceleration: IPrepareSteerCrowdContactSteerCrowdContactLaw["acceleration"] =
      law?.acceleration;
    const normal: IPush | undefined =
      acceleration === undefined || placed.length === 0
        ? undefined
        : { x: 0, z: 0 };
    const meetingIndices: number[] = [];
    const meetingLaws: IMeeting[] = [];
    for (const [k, agent] of walkers.entries()) {
      if (t < agent.start) continue;
      const px: number = x[4 * k]!;
      const pz: number = x[4 * k + 1]!;
      const vx: number = x[4 * k + 2]!;
      const vz: number = x[4 * k + 3]!;

      const reach: readonly number[] = near(k);

      // The desired velocity: along the goals, slowed on arrival, mixed with the neighbours' heading.
      const follow: IWalker["follow"] =
        law === undefined ? agent.follow : agent.contactFollow;
      const want: ISteerAutoMovieCrowdGeometryFollowResult = follow(px, pz);
      let ex: number = want.x;
      let ez: number = want.z;
      const p: number = agent.herding;
      if (p > 0) {
        // The neighbours' velocities, each weighted by Tukey's biweight `(1 - (d / NEIGHBOURHOOD)^2)^2`, compact and continuously differentiable, over the agent's own desired speed: a mean heading that grows from nothing as the neighbours set off, so the right-hand side stays Lipschitz and the integration well posed.
        let mx: number = 0;
        let mz: number = 0;
        let weight: number = 0;
        for (const j of reach) {
          const d: number =
            Math.hypot(x[4 * j]! - px, x[4 * j + 1]! - pz) / AutoMovieEngineMotionCrowd.NEIGHBOURHOOD;
          if (d >= 1) continue;
          const w: number = (1 - d * d) ** 2;
          mx += w * x[4 * j + 2]!;
          mz += w * x[4 * j + 3]!;
          weight += w;
        }
        if (weight > 0) {
          const speed: number = law?.speed ?? agent.speed;
          ex = (1 - p) * ex + (p * mx) / (weight * speed);
          ez = (1 - p) * ez + (p * mz) / (weight * speed);
          const e: number = Math.hypot(ex, ez);
          if (e > 1e-9) {
            ex /= e;
            ez /= e;
          }
        }
      }
      let ax: number = (want.speed * ex - vx) / tau;
      let az: number = (want.speed * ez - vz) / tau;

      // Keep the agents in horizon reach in canonical order for the projection.
      meetingIndices.length = 0;
      meetingLaws.length = 0;
      for (const j of reach) {
        const qx: number = x[4 * j]!;
        const qz: number = x[4 * j + 1]!;
        const wx: number = x[4 * j + 2]!;
        const wz: number = x[4 * j + 3]!;
        const separation: number = Math.hypot(qx - px, qz - pz);
        const radius: number = agent.radius + radii[j]!;
        const gap: number = separation - radius;
        if (!(gap <= Math.hypot(vx - wx, vz - wz) * t0)) continue;
        const pair: IMeeting = meetingOf(radius);
        meetingIndices.push(j);
        meetingLaws.push(pair);
        const hit: ISteerAutoMovieCrowdGeometryHit | null = pair.discs(
          px,
          pz,
          vx,
          vz,
          qx,
          qz,
          wx,
          wz,
          separation,
        );
        const push: IPush | null = pushed(hit);
        if (push !== null) {
          ax += push.x;
          az += push.z;
        }
        if (acceleration !== undefined && gap < 0 && hit?.time === 0) {
          const added: IPush = acceleration(
            -gap,
            hit.nx,
            hit.nz,
            hit.ux,
            hit.uz,
          );
          ax += added.x;
          az += added.z;
        }
      }
      // An obstacle is cut as an agent is: one whose gap exceeds what the
      // agent, at the larger of its speed and its cap, and the obstacle's own
      // motion can close within the horizon exerts nothing and adds no
      // half-plane (RVO2's Agent::computeNeighbors keeps only the obstacles
      // within timeHorizonObst * maxSpeed + radius).
      const { top }: IWalker = agent;
      const pace: number = Math.max(speeds[k]!, top);
      const reached: IPlaced[] = [];
      for (const obstacle of placed) {
        const { distance, polygon, velocity }: IPlaced = obstacle;
        const gap: number = distance(px, pz, normal) - agent.radius;
        if (!(gap <= (pace + Math.hypot(velocity.x, velocity.z)) * t0))
          continue;
        reached.push(obstacle);
        const ux: number = vx - velocity.x;
        const uz: number = vz - velocity.z;
        const push: IPush | null = pushed(
          polygon(px, pz, ux, uz, agent.radius, agent.cap),
        );
        if (push !== null) {
          ax += push.x;
          az += push.z;
        }
        if (
          acceleration !== undefined &&
          normal !== undefined &&
          gap < 0 &&
          (normal.x !== 0 || normal.z !== 0)
        ) {
          const added: IPush = acceleration(-gap, normal.x, normal.z, ux, uz);
          ax += added.x;
          az += added.z;
        }
      }

      // A position moves at the velocity nearest the agent's own that keeps it clear of every other agent for the horizon, taking its share of each avoidance, and no faster than its maximum (the ORCA velocity projection; an infeasible program may return a fallback).
      // The share (the alpha-weighted reciprocity of van den Berg, Lin and Manocha 2008, with the uneven split of its generalisations): half while both can take their half within their speed caps (`capacity`); otherwise the capped one takes what its cap allows and the other the rest, and against an agent that does not avoid, all it can.
      const lines: IAutoMovieSolveHalfPlaneProgram.ILine[] = [];

      // Each obstacle's velocity obstacle, left by the agent alone since an obstacle does not avoid; listed first, as the obstacles' lines are in van den Berg et al.'s program.
      for (const { line: lineOf, velocity } of reached) {
        const line: IAutoMovieSolveHalfPlaneProgram.ILine | null = lineOf(
          px,
          pz,
          vx,
          vz,
          velocity.x,
          velocity.z,
          agent.radius,
          top,
        );
        if (line !== null) lines.push(line);
      }
      const hard: number = lines.length;
      for (let index: number = 0; index < meetingIndices.length; ++index) {
        const j: number = meetingIndices[index]!;
        const other: IWalker = walkers[j]!;
        const change: ISteerAutoMovieCrowdGeometryChange = meetingLaws[
          index
        ]!.change(
          px,
          pz,
          vx,
          vz,
          x[4 * j]!,
          x[4 * j + 1]!,
          x[4 * j + 2]!,
          x[4 * j + 3]!,
        );
        const own: number = agent.capacity(vx, vz, change.x, change.z);
        // An agent that has not set off stands and avoids nobody.
        const theirs: number =
          t < other.start || !(other.top > 0)
            ? 0
            : other.capacity(
                x[4 * j + 2]!,
                x[4 * j + 3]!,
                -change.x,
                -change.z,
              );
        const share: number = Math.min(own, Math.max(1 - theirs, 0.5));
        lines.push({
          point: { x: vx + share * change.x, y: vz + share * change.z },
          direction: { x: change.dx, y: change.dz },
        });
      }
      // The obstacles' half-planes stay hard when the program is infeasible: walkers may crowd one another but not enter an obstacle.
      const moved: IAutoMovieSolveHalfPlaneProgram.IPoint =
        AutoMovieEngineMath.solveHalfPlaneProgram(
          lines,
          top,
          { x: vx, y: vz },
          hard,
        ).point;
      dx[4 * k] = moved.x;
      dx[4 * k + 1] = moved.y;
      dx[4 * k + 2] = ax;
      dx[4 * k + 3] = az;
    }
    return { dx };
  }
  const x0: number[] = [];
  for (const i of order) x0.push(agents[i]!.at.x, agents[i]!.at.z, 0, 0);
  function integrate(
    start: number,
    end: number,
    initial: readonly number[],
    law: IPrepareSteerCrowdContactSteerCrowdContactLaw | undefined,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: (
        t: number,
        x: readonly number[],
      ): IAutoMovieIntegrateMotionTrajectory.IRate => rate(t, x, law),
      x0: initial,
      start,
      end,
      h,
    });
  }
  let trajectory: ISteerCrowdTrajectory;
  if (contact !== undefined && contactStart > props.start) {
    // Each leg owns its boundary derivative, so a Runge–Kutta stage or a
    // Hermite read before onset never sees the new law.
    const before: ISteerCrowdTrajectory = integrate(
      props.start,
      contactStart,
      x0,
      undefined,
    );
    const after: ISteerCrowdTrajectory = integrate(
      contactStart,
      props.end,
      before.at(contactStart).x,
      contact,
    );
    trajectory = {
      times: [...before.times.slice(0, -1), ...after.times],
      at: (t: number): IAutoMovieIntegrateMotionTrajectory.IState =>
        (t < contactStart ? before : after).at(t),
    };
  } else trajectory = integrate(props.start, props.end, x0, contact);

  // Arrivals and contacts at the knots.
  const seated: ISteerCrowdContactsSeated[] = agents.map(
    (agent: ISteerAutoMovieCrowdGeometryAgent): ISteerCrowdContactsSeated => ({
      agent,
      slot: 0,
    }),
  );
  order.forEach((i: number, k: number): void => {
    seated[i]!.slot = k;
  });
  const { arrival, contacts }: ISteerCrowdContactsResult =
    steerCrowdContacts(seated, obstacleDistances, trajectory);

  // Agent readers at one film second share the interpolated crowd state.
  let sampledAt: number | undefined;
  let sampledState: readonly number[] | undefined;
  function sampleState(t: number): readonly number[] {
    if (sampledState === undefined || !Object.is(sampledAt, t)) {
      sampledState = trajectory.at(t).x;
      sampledAt = t;
    }
    return sampledState;
  }

  return {
    trajectories: seated.map(
      (
        { slot }: ISteerCrowdContactsSeated,
        i: number,
      ): IAutoMovieCrowdAgent.ITrajectory => ({
        at: prepareAt(sampleState, slot),
        arrival: arrival[i]!,
      }),
    ),
    contacts,
  };
}
