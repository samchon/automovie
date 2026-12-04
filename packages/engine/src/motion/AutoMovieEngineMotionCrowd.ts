import type {
  IAutoMovieCrowdAgent,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieSolveHalfPlaneProgram,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMotionTrajectory } from "./AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEngineMotionPlan } from "./IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareFlock } from "../internal/crowd-motion/prepareFlock";
import { prepareSteerCrowdContact } from "./internal/prepareSteerCrowdContact";
import { steerAutoMovieCrowdGeometry } from "./internal/steerAutoMovieCrowdGeometry";
import { steerCrowdContacts } from "./internal/steerCrowdContacts";
import { steerCrowdNeighbours } from "./internal/steerCrowdNeighbours";

/** Public crowd steering operations for Engine Motion. */
export namespace AutoMovieEngineMotionCrowd {
  /** Relaxation time of the driving term, seconds. */
  export const RELAXATION: number = 0.5;
  /** Interaction horizon, seconds. */
  export const HORIZON: number = 3;
  /** Energy scale, square metres per second squared. */
  export const K: number = 1.5;
  /** Largest steering push, metres per second squared. */
  export const CAP: number = 20;
  /** Neighbourhood distance used for heading alignment, metres. */
  export const NEIGHBOURHOOD: number = 2;
  /** Desired travel time ahead of the nearest goal, seconds. */
  export const LOOKAHEAD: number = 1;
  /** Desired arrival relaxation time, seconds. */
  export const ARRIVAL: number = 2;
  /** Maximum speed multiplier when an agent gives none. */
  export const MAXIMUM: number = 1.3;

  /**
   * Plan trajectories for a crowd while agents anticipate nearby agents and
   * obstacles.
   *
   * The pass plans each trajectory once. Every agent heads for its goals at its own
   * desired speed and avoids the others and the obstacles by anticipation, the
   * whole crowd integrated together on a fixed step and each agent's trajectory read
   * back by time.
   *
   * Each agent's acceleration is the social force model's driving term toward its
   * desired velocity, `(v0 e0 - v) / tau` with the relaxation time `tau` (Helbing
   * and Molnar 1995, Phys Rev E 51:4282), plus the anticipatory interaction of
   * the universal power law (Karamouzas, Skinner and Guy 2014, Phys Rev Lett
   * 113:238701): with every other agent and obstacle it would meet within the
   * time to collision `t` at the current velocities, the force is minus the
   * spatial gradient of `E(t) = k t^-2 exp(-t / t0)`, cut at the horizon: a
   * contact predicted later than `t0` exerts nothing. The paper's `t0`, about 3
   * s, is its estimate of the interaction's intrinsic range, and its measured
   * energy "quickly vanishes" past the observed range, "suggesting a truncation
   * of the interaction when the time-to-collision is large"; the cut makes that
   * truncation exact at `t0` (this repository's ruling: the paper's law itself
   * decays smoothly and its simulation code could not be read). The cut makes the
   * interaction local. Two discs `d` apart with summed radii `R` close their gap
   * no faster than their relative speed `|v_i - v_j|`, so when `d - R > |v_i -
   * v_j| t0` they cannot touch within the horizon and their term is exactly zero;
   * such a pair's reciprocal half-plane is dropped with it, as van den Berg et
   * al.'s RVO2 library keeps only the agents within its neighbour distance
   * (Agent::computeNeighbors, eighborDist). An obstacle is cut alike: when the
   * agent's gap to its footprint exceeds `(max(|v|, maximum) + |w|) t0`, `w` the
   * obstacle's velocity, the agent cannot reach it within the horizon at its
   * speed or its cap, so the obstacle exerts nothing and adds no half-plane, as
   * RVO2 keeps only the obstacles within imeHorizonObst * maxSpeed + radius. Each
   * evaluation finds the pairs inside that bound with a uniform grid
   * (`steerCrowdNeighbours`) whose cell is the largest reach any agent
   * has, `max(NEIGHBOURHOOD, 2 (r_max + v_max t0))`, then tests each candidate
   * exactly; candidates are visited in ascending order, the order of a full scan,
   * so every sum is formed as before and the trajectories stay deterministic. That
   * gradient is `k exp(-t / t0) t^-2 (2 / t + 1 / t0)` along the contact normal
   * `n` at the predicted collision, divided by the closing speed along it, `-(n .
   * u)`, so the push grows as a collision nears in time and is aimed away from
   * where it would happen. The desired direction `e0` follows the goals as
   * Reynolds's path following does (Reynolds 1999): toward the point `LOOKAHEAD`
   * seconds of desired travel past the agent's nearest point on the polyline of
   * its start and goals, slowed within `ARRIVAL` relaxation times of desired
   * travel from its destination; with a herding share `p` it is `N[(1 - p) e0 + p
   * <v_j> / v0]` (Helbing, Farkas and Vicsek 2000, Nature 407:487), `<v_j>` the
   * mean velocity of the agents within `NEIGHBOURHOOD`, each weighted by Tukey's
   * biweight kernel `(1 - (d / NEIGHBOURHOOD)^2)^2` (Beaton and Tukey 1974; the
   * compactly supported smoothing kernels of SPH and Wendland's family are of the
   * same kind): the paper's mean heading of the neighbours, read with a compact,
   * continuously differentiable weight that falls to nothing at the
   * neighbourhood's edge and a velocity that grows from rest, so the right-hand
   * side is Lipschitz, which a well-posed integration needs (Picard and
   * Lindelof), and no neighbour's entry or start jumps it. At each integration
   * stage, the position rate comes from projecting the agent's own velocity into
   * its `maximum` speed disc and the reciprocal avoidance half-planes over the
   * horizon `t0` (van den Berg, Guy, Lin and Manocha 2011,
   * `solveHalfPlaneProgram`): the anticipatory force steers, and the
   * half-plane program supplies a projected position rate at each integration
   * stage. The program can return a fallback when its constraints are infeasible.
   * An obstacle takes part in the anticipatory push and also in the program. Its
   * half-plane is the agent's own exit from the obstacle's velocity obstacle
   * relative to its motion (Fiorini and Shiller 1998), so an obstacle that
   * overtakes, meets or crosses the agent is anticipated by its velocity. The
   * exit is the nearest the agent's speed can reach
   * (`steerAutoMovieCrowdGeometry.obstacle`). The program keeps the obstacles'
   * half-planes hard when it falls back, as van den Berg et al. keep theirs, so
   * agents may crowd one another but do not give way into an obstacle. The
   * sampled diagnostics cannot certify clearance between knots.
   *
   * The state of the whole crowd is one vector handed to the engine's one
   * fixed-step integrator, `integrateMotionTrajectory` (#3424), so every agent
   * sees every other at the same instant (a synchronous update) and the trajectories
   * are read back by its Hermite interpolation. Agents with distinct sort keys
   * are integrated in a canonical order, so listing them in another order gives
   * bit-identical trajectories. Interaction couples agents: adding one changes the
   * others' trajectories. The pass is kinematic and reports a pair in `contacts` when
   * the pair overlaps at two successive knots.
   *
   * For disc animation, `panic` adds overlap-proportional outward acceleration
   * and tangential damping. An onset inside the pass splits integration at
   * that film second. The coefficients are mass-normalized, in s^-2 and
   * (m s)^-1, respectively. The response uses
   * the relative planar velocity of two discs or the obstacle's translation
   * rate. A coincident disc pair has no contact normal. The authored speed
   * becomes each disc's desired speed and its existing position-speed cap still
   * applies. Use a step that resolves the authored contact coefficients.
   *
   * The force scale `K` is the energy's normalisation, which the paper fixes only
   * up to units (E(1) = 1 in its figure); the published simulation's own
   * constants, its force cap and its sensing range were searched for (the paper's
   * supplement and the authors' page could not be read) and are provisional here,
   * as is every other named constant marked so.
   * @param props Agents, obstacles, integration interval and step, steering law
   * times and optional overlap response.
   * @returns Each agent's trajectory in the order given, and the contacts.
   * @throws For a nonpositive agent radius or speed, an empty goal list, or a
   * nonforward interval. An active contact law requires nonnegative coefficients
   * and a positive desired speed.
   */
  export function steer(
    props: IAutoMovieSteerCrowd.IProps,
  ): IAutoMovieSteerCrowd.IResult {
    const tau: number = props.law?.relaxation ?? RELAXATION;
    const t0: number = props.law?.horizon ?? HORIZON;
    const h: number =
      props.step ??
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const agents: steerAutoMovieCrowdGeometry.IAgent[] = props.agents.map(
      (
        a: IAutoMovieCrowdAgent,
        i: number,
      ): steerAutoMovieCrowdGeometry.IAgent => {
        const admit = (name: string, value: number): void => {
          if (value <= 0)
            throw new Error(
              `steerAutoMovieCrowd: agent ${i}'s ${name} ${value} is not positive`,
            );
        };
        admit("radius", a.radius);
        admit("speed", a.speed);
        return steerAutoMovieCrowdGeometry.planAgent(a, i);
      },
    );
    const obstacles: readonly IAutoMovieCrowdAgent.IObstacle[] =
      props.obstacles ?? [];
    const n: number = agents.length;
    if (n === 0) return { trajectories: [], contacts: [] };

    const settings: IAutoMovieSteerCrowd.IPanic | undefined = props.panic;
    const contactStart: number = settings?.start ?? props.start;
    const contact: prepareSteerCrowdContact.ISteerCrowdContactLaw | undefined =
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
          steerAutoMovieCrowdGeometry.compare(agents[a]!, agents[b]!) || a - b,
      );
    // Each agent in canonical order with the readers its own constants fix.
    const radii: readonly number[] = order.map(
      (i: number): number => agents[i]!.radius,
    );
    const walkers: readonly IWalker[] = order.map((i: number): IWalker => {
      const agent: steerAutoMovieCrowdGeometry.IAgent = agents[i]!;
      const { radius, speed }: steerAutoMovieCrowdGeometry.IAgent = agent;
      const top: number = agent.maximum ?? MAXIMUM * speed;
      const path: steerAutoMovieCrowdGeometry.IPath =
        steerAutoMovieCrowdGeometry.pathOf(agent);
      const followSpeed: number = firstSpeed ?? speed;
      const follow: IWalker["follow"] = steerAutoMovieCrowdGeometry.prepareFollow(
        path,
        followSpeed,
        tau,
        LOOKAHEAD,
        ARRIVAL,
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
            : steerAutoMovieCrowdGeometry.prepareFollow(
                path,
                contactSpeed,
                tau,
                LOOKAHEAD,
                ARRIVAL,
              ),
        capacity: steerAutoMovieCrowdGeometry.prepareCapacity(top),
        cap: steerAutoMovieCrowdGeometry.prepareDiscs(radius),
      };
    });

    // Pairs with the same summed radius share both laws, once they meet the horizon cut.
    const meetings: Map<number, IMeeting> = new Map();
    function meetingOf(radius: number): IMeeting {
      const found: IMeeting | undefined = meetings.get(radius);
      if (found !== undefined) return found;
      const meeting: IMeeting = {
        discs: steerAutoMovieCrowdGeometry.prepareDiscs(radius),
        change: steerAutoMovieCrowdGeometry.prepareChange(radius, t0, h),
      };
      meetings.set(radius, meeting);
      return meeting;
    }

    // The widest radius, for the neighbour cut.
    const widest: number = Math.max(...radii);
    const neighbours: (
      x: readonly number[],
      cell: number,
    ) => steerCrowdNeighbours.Query = steerCrowdNeighbours.prepareSteerCrowdNeighbours(
      n,
    );
    const pushed: (
      hit: steerAutoMovieCrowdGeometry.IHit | null,
    ) => IPush | null = preparePush(t0);
    const prepareObstacle: (
      corners: readonly IAutoMovieVector3[],
    ) => steerAutoMovieCrowdGeometry.IObstacle =
      steerAutoMovieCrowdGeometry.prepareObstacle(t0, h);
    function placeObstacle(
      corners: readonly IAutoMovieVector3[],
      velocity: IAutoMovieVector3,
      deferLine: boolean = false,
    ): IPlaced {
      const edges: readonly steerAutoMovieCrowdGeometry.IEdge[] =
        steerAutoMovieCrowdGeometry.edgesOf(corners);
      const distance: IPlaced["distance"] =
        steerAutoMovieCrowdGeometry.prepareSignedDistance(edges);
      const polygon: IPlaced["polygon"] =
        steerAutoMovieCrowdGeometry.preparePolygon(edges);
      // Only moving placements own their corners beyond this call.
      if (!deferLine)
        return { velocity, distance, polygon, line: prepareObstacle(corners) };
      let line: steerAutoMovieCrowdGeometry.IObstacle | undefined;
      return {
        velocity,
        distance,
        polygon,
        get line(): steerAutoMovieCrowdGeometry.IObstacle {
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
        const footprint = steerAutoMovieCrowdGeometry.prepareFootprint(obstacle);
        const velocity = steerAutoMovieCrowdGeometry.prepareVelocity(obstacle);
        return {
          place: (t: number): IPlaced =>
            placeObstacle(footprint(t), velocity(t), true),
          distanceAt: (t: number): steerCrowdContacts.Distance =>
            steerAutoMovieCrowdGeometry.prepareSignedDistance(
              steerAutoMovieCrowdGeometry.edgesOf(footprint(t)),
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
      law: prepareSteerCrowdContact.ISteerCrowdContactLaw | undefined,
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
      const near: steerCrowdNeighbours.Query = neighbours(
        x,
        Math.max(NEIGHBOURHOOD, 2 * (widest + fastest * t0)),
      );
      const dx: number[] = new Array<number>(4 * n).fill(0);
      const placed: readonly IPlaced[] = obstacleReaders.map(
        ({ place }: IObstacleReader): IPlaced => place(t),
      );
      const acceleration: prepareSteerCrowdContact.ISteerCrowdContactLaw["acceleration"] =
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
        const want: steerAutoMovieCrowdGeometry.IFollowResult = follow(px, pz);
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
              Math.hypot(x[4 * j]! - px, x[4 * j + 1]! - pz) / NEIGHBOURHOOD;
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
          const hit: steerAutoMovieCrowdGeometry.IHit | null = pair.discs(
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
          const change: steerAutoMovieCrowdGeometry.IChange = meetingLaws[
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
      law: prepareSteerCrowdContact.ISteerCrowdContactLaw | undefined,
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
    const seated: steerCrowdContacts.ISeated[] = agents.map(
      (agent: steerAutoMovieCrowdGeometry.IAgent): steerCrowdContacts.ISeated => ({
        agent,
        slot: 0,
      }),
    );
    order.forEach((i: number, k: number): void => {
      seated[i]!.slot = k;
    });
    const { arrival, contacts }: steerCrowdContacts.IResult =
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
          { slot }: steerCrowdContacts.ISeated,
          i: number,
        ): IAutoMovieCrowdAgent.ITrajectory => ({
          at: prepareAt(sampleState, slot),
          arrival: arrival[i]!,
        }),
      ),
      contacts,
    };
  }

  /** One animal of a flock. */
  export interface IFlockAgent {
    /** Where it starts, world metres. */
    at: IAutoMovieVector3;

    /** Its velocity then, metres per second, nonzero. */
    velocity: IAutoMovieVector3;
  }

  /** What everyone in a flock does. */
  export interface IFlock {
    /** The animals, at least one. */
    agents: readonly IFlockAgent[];

    /** Metres within which an animal moves away from the others. */
    repulsion: number;

    /** Metres within which it turns the way they go, at least `repulsion`. */
    orientation: number;

    /** Metres within which it moves toward them, at least `orientation`. */
    attraction: number;

    /** The angle it sees over, degrees, above 0 to 360. */
    vision: number;

    /** The speed it flies or swims, metres per second, positive. */
    speed: number;

    /** The fastest it turns, degrees per second, positive. */
    turn: number;

    /** The spread of its heading's noise, degrees, not negative. */
    noise: number;

    /** Where the flock heads at a film second, world metres; nowhere absent. */
    goal?: (t: number) => IAutoMovieVector3;

    /** The goal's weight against the others, 0 to 1; 0.5 when absent. */
    lead?: number;

    /** Spheres it avoids; none when absent. */
    obstacles?: readonly IFlockObstacle[];

    /** The lowest world height flown; unlimited when absent. */
    floor?: number;

    /** The highest world height; unlimited when absent. */
    ceiling?: number;

    /** The first film second. */
    start: number;

    /** The last film second, after `start`. */
    end: number;

    /** Seconds between the planned keys; 0.1 when absent. */
    step?: number;

    /** The seed of the noise; equal seeds give equal flocks. */
    seed: string;
  }

  /** A sphere a flock avoids. */
  export interface IFlockObstacle {
    /** Its centre at a film second, world metres. */
    centre: (t: number) => IAutoMovieVector3;

    /** Its radius, metres, positive. */
    radius: number;

    /** Metres beyond it at which animals flee it as a predator; 0 absent. */
    fear?: number;
  }

  /** A planned flock. */
  export interface IFlockPlan {
    /** Each animal's motion, in the agents' order. */
    agents: readonly IAutoMovieEngineMotionPlan[];

    /** How aligned the flock is at a film second, 0 to 1. */
    polarization: (t: number) => number;

    /** How much it turns about its centre at a film second, 0 to 1. */
    milling: (t: number) => number;
  }

  /** Why a flock is refused. */
  export type FlockRefusal = "agents" | "zones" | "speed" | "seconds";

  /**
   * Plans a flock, a school or a swarm in three dimensions.
   *
   * Use it for birds, fish and insects. For people on a floor use `steer`. The
   * seed draws each animal's heading noise; skill changes nothing.
   *
   * A wide `orientation` zone gives a flock that flies together, and a narrow
   * one a mill or a swarm. `polarization` and `milling` report which.
   *
   * Follows Couzin, Krause, James, Ruxton and Franks 2002, "Collective memory
   * and spatial sorting in animal groups", J. Theor. Biol. 218:1.
   *
   * @param props The animals, their zones and the window.
   * @returns The flock, or a refusal: `agents` (axis `agents`) for none: give
   *   one; `zones` (axis `orientation` or `attraction`) out of order: use one
   *   in `feasible`; `speed` (axis `speed` or `turn`) not positive: give one
   *   that is; `seconds` (axis `end`) not after `start`: move it later.
   */
  export function flock(
    props: IFlock,
  ):
    | IAutoMovieMotionPreparationSuccess<IFlockPlan>
    | IAutoMovieEngineRefusal<FlockRefusal> {
    return prepareFlock(props);
  }

  /*
   * A reader of one agent's place and velocity.
   */
  function prepareAt(
    sampleState: (t: number) => readonly number[],
    slot: number,
  ): (t: number) => ISteerCrowdAtResult {
    const first: number = 4 * slot;
    return (t: number): ISteerCrowdAtResult => {
      const state: readonly number[] = sampleState(t);
      return {
        position: { x: state[first]!, y: 0, z: state[first + 1]! },
        velocity: { x: state[first + 2]!, y: 0, z: state[first + 3]! },
      };
    };
  }

  type ISteerCrowdTrajectory = Pick<
    IAutoMovieIntegrateMotionTrajectory.ITrajectory,
    "times" | "at"
  >;

  /*
   * A reader of the anticipatory push of one predicted contact, null where the
   * contact pushes nothing.
   */
  function preparePush(
    horizon: number,
  ): (hit: steerAutoMovieCrowdGeometry.IHit | null) => IPush | null {
    const slope: number = 1 / horizon;
    return (hit: steerAutoMovieCrowdGeometry.IHit | null): IPush | null => {
      if (hit === null) return null;
      const { time, nx, nz, ux, uz }: steerAutoMovieCrowdGeometry.IHit = hit;
      // A present overlap is a time to collision of zero, the energy's singularity: the pair is pushed apart at the cap, as the power law's reference implementation treats a collision.
      if (time === 0) return { x: CAP * nx, z: CAP * nz };
      // The law is cut at its horizon: a contact predicted later than `horizon` pushes nothing.
      if (time > horizon) return null;
      const closing: number = -(nx * ux + nz * uz);
      if (closing <= 1e-9) return null;
      const tt: number = Math.max(time, 1e-3);
      const size: number = Math.min(
        CAP,
        (K * Math.exp(-tt / horizon) * (2 / tt + slope)) / (tt * tt * closing),
      );
      return { x: size * nx, z: size * nz };
    };
  }

  /*
   * A push, metres per second squared.
   */
  interface IPush {
    x: number;
    z: number;
  }

  /*
   * One agent with the readers its own constants fix.
   */
  interface IWalker {
    radius: number;
    speed: number;
    start: number;
    herding: number;

    /*
     * Its speed cap, metres per second.
     */
    top: number;

    /*
     * Its desired heading and speed at a place.
     */
    follow: (
      px: number,
      pz: number,
    ) => steerAutoMovieCrowdGeometry.IFollowResult;

    /** Goal following at the contact interval's desired speed. */
    contactFollow: IWalker["follow"];

    /*
     * The share of a velocity change it can take.
     */
    capacity: (vx: number, vz: number, ux: number, uz: number) => number;

    /*
     * Its first contact with a corner.
     */
    cap: steerAutoMovieCrowdGeometry.IDiscs;
  }

  /*
   * The two meeting laws for one summed disc radius.
   */
  interface IMeeting {
    /*
     * Their first contact.
     */
    discs: steerAutoMovieCrowdGeometry.IDiscs;

    /*
     * The change of velocity that keeps them apart.
     */
    change: (
      px: number,
      pz: number,
      vx: number,
      vz: number,
      qx: number,
      qz: number,
      wx: number,
      wz: number,
    ) => steerAutoMovieCrowdGeometry.IChange;
  }

  /*
   * The steering and contact readers for one obstacle.
   */
  interface IObstacleReader {
    place: (t: number) => IPlaced;
    distanceAt: steerCrowdContacts.DistanceAt;
  }

  /* One obstacle at one evaluation. */
  interface IPlaced {
    velocity: IAutoMovieVector3;
    distance: steerAutoMovieCrowdGeometry.SignedDistance;
    polygon: (
      px: number,
      pz: number,
      ux: number,
      uz: number,
      r: number,
      discs: steerAutoMovieCrowdGeometry.IDiscs,
    ) => steerAutoMovieCrowdGeometry.IHit | null;
    line: steerAutoMovieCrowdGeometry.IObstacle;
  }

  interface ISteerCrowdAtResult {
    position: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
  }
}
