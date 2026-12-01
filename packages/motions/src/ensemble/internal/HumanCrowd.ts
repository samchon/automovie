import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionCrowd,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCrowdAgent,
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanResponse } from "../../skill/internal/HumanResponse";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_ATTRIBUTE_EFFECTS } from "./HUMAN_ATTRIBUTE_EFFECTS";
import { HumanAttribute } from "./HumanAttribute";
import { RUN_GAITS } from "../../compose/locomotion/run";
import { WALK_FROUDE } from "../../compose/locomotion/WALK_FROUDE";

/*
 * A crowd that keeps no formation, steered: each member (or each walking group,
 * as one agent) heads for its goals at its own drawn speed and avoids the
 * others and the obstacles, by one plan-time pass of the engine's
 * `AutoMovieEngineMotionCrowd`. The pass gives each member a trajectory; the member's own
 * walk or run then keeps station on it (`walkStation`), so its feet are still
 * whole steps.
 *
 * A member's agent is a disc of its shoulders' half breadth (the shoulder
 * joint's half width plus the upper arm's radius) at its desired speed: its
 * gait's speed at its leg length by dynamic similarity (the walk's normal
 * Froude number, or the run's), scaled by a normal draw with the coefficient of
 * variation of pedestrians' desired speeds, 0.26 over 1.34 m/s (Helbing and
 * Molnar 1995), by fatigue, and in flight by morale
 * (`HUMAN_ATTRIBUTE_EFFECTS`). Its start is the cue plus its latency
 * (`HumanResponse`), and in flight its herding share is morale's. Every draw is
 * keyed by the member; adding a member changes the others' trajectories (they avoid
 * it) but never their draws.
 */
export namespace HumanCrowd {
  /*
   * The coefficient of variation of desired walking speeds: 0.26 over 1.34 m/s
   * (Helbing and Molnar 1995).
   */
  export const SPREAD: number = 0.26 / 1.34;

  /*
   * The least share of its gait's speed a member's draw may give: one half,
   * about 2.6 `SPREAD`s below the mean (provisional: a floor that keeps the
   * normal draw's far tail from a walker who barely moves).
   */
  export const SLOWEST: number = 0.5;

  /*
   * Seconds between two samples of a steered trajectory, and between two checks of
   * a manoeuvre's spacing: the 24 frames a second the motion's checks are read
   * at (provisional: no film's own rate is known to the laws).
   */
  export const STEP: number = 1 / 24;

  /*
   * What a member's desire reads of its ensemble: the seed and the id.
   */
  export interface IDesiredEnsemble {
    /*
     * The ensemble's seed and id.
     */
    input: Pick<IAutoMovieMotionHumanEnsemble.IInput, "seed" | "id">;
  }

  /*
   * What a member's desire reads of it.
   */
  export interface IDesiredMember extends Pick<
    IAutoMovieMotionHumanEnsemble.IMember,
    "index" | "proficiency" | "attributes"
  > {
    /*
     * The member's hip height.
     */
    body: IDesiredMemberBody;
  }

  /*
   * What a member's half breadth reads of it.
   */
  export interface IHalfMember {
    /*
     * The member's shoulder half width and upper arm radius.
     */
    body: IHalfMemberBody;
  }

  /*
   * A member's desired speed and delay as the pass draws them: its gait's speed
   * at its leg length scaled by its keyed normal draw (floored at `SLOWEST`,
   * its spread widened in flight by low morale's fluctuation,
   * `HUMAN_ATTRIBUTE_EFFECTS.morale.fluctuation`), by fatigue and in flight by
   * morale, and its response latency when the request names one.
   * Parameter ensemble: The ensemble.
   * Parameter request: The request.
   * Returns: The reader of a member's desire, with the effects the request
   * reads prepared once.
   */
  export function prepareDesired(
    ensemble: IDesiredEnsemble,
    request: Pick<IAutoMovieMotionHumanCrowd.IRequest, DesiredRequest>,
  ): (m: IDesiredMember) => IAutoMovieMotionHumanCrowd.IDesired {
    const froude: number =
      request.gait === "walk" ? WALK_FROUDE.normal : RUN_GAITS.run.froude;
    const fluctuation: ReturnType<typeof HumanAttribute.prepareEffect> =
      HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.fluctuation);
    const pace: ReturnType<typeof HumanAttribute.prepareEffect> =
      HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.fatigue.pace);
    const moraleSpeed: ReturnType<typeof HumanAttribute.prepareEffect> =
      HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.speed);
    return (m: IDesiredMember): IAutoMovieMotionHumanCrowd.IDesired => {
      const skill: IAutoMovieMotionHumanSkill = HumanSkill.resolve(
        m.proficiency,
        ensemble.input.seed,
      );
      const random: IAutoMovieRandom = HumanAttribute.stream(
        ensemble.input.seed,
        ensemble.input.id,
        m.index,
        "crowd",
      );
      const speed: number =
        Math.sqrt(
          froude * AutoMovieEngineGravity.STANDARD * m.body.measure.hipHeight,
        ) *
        Math.max(
          SLOWEST,
          1 +
            SPREAD *
              (request.flight === true
                ? fluctuation(m.attributes.morale, 1)
                : 1) *
              HumanSkill.normal(random, 0),
        ) *
        pace(m.attributes.fatigue, 0) *
        (request.flight === true ? moraleSpeed(m.attributes.morale, 1) : 1);
      const delay: number =
        request.latency === undefined
          ? 0
          : HumanResponse.latency(
              skill,
              HumanAttribute.stream(
                ensemble.input.seed,
                ensemble.input.id,
                m.index,
                "crowd:latency",
              ),
              request.latency,
              false,
              m.attributes,
            );
      return { speed, delay };
    };
  }

  /*
   * Plan the crowd's routes and sample all leaders together on the 24 Hz trajectory
   * grid. A group shares its leader's route and arrival. The combined breadth
   * disc is a steering proxy; placed members' clearances depend on their
   * formation offsets and trajectory heading.
   * Parameter ensemble: The ensemble.
   * Parameter request: The goals, the gait, the cue and the obstacles.
   * Returns: The trajectory frames and arrivals.
   * When two steering proxies, or a proxy and an
   * obstacle, overlap at two successive integration knots.
   */
  export function steer(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    request: IAutoMovieMotionHumanCrowd.IRequest,
  ): IAutoMovieMotionHumanCrowd.IResult {
    const members: readonly IAutoMovieMotionHumanEnsemble.IMember[] =
      ensemble.members;
    const grouped: (IAutoMovieMotionHumanEnsemble.IGroup | undefined)[] =
      new Array<IAutoMovieMotionHumanEnsemble.IGroup | undefined>(
        members.length,
      ).fill(undefined);
    for (const group of request.groups ?? [])
      for (const index of group.members) grouped[index] = group;

    const desire: ReturnType<typeof prepareDesired> = prepareDesired(
      ensemble,
      request,
    );
    const herding: ReturnType<typeof HumanAttribute.prepareEffect> =
      HumanAttribute.prepareEffect(HUMAN_ATTRIBUTE_EFFECTS.morale.herding);

    // One agent per lone member and per group, led by its first member.
    const leaders: IAutoMovieMotionHumanEnsemble.IMember[] = members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        (grouped[m.index]?.members[0] ?? m.index) === m.index,
    );
    const agents: IAutoMovieCrowdAgent[] = leaders.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieCrowdAgent => {
        const group: IAutoMovieMotionHumanEnsemble.IGroup | undefined =
          grouped[m.index];
        const breadth: number = (group?.members ?? [m.index]).reduce(
          (sum: number, i: number): number => sum + 2 * half(members[i]!),
          0,
        );
        const { speed, delay }: IAutoMovieMotionHumanCrowd.IDesired = desire(m);
        return {
          at: m.place.at,
          goal: request.goals(m),
          radius: breadth / 2,
          speed,
          start: request.start + delay,
          ...(request.flight === true
            ? { herding: herding(m.attributes.morale, 1) }
            : {}),
        };
      },
    );
    const obstacles: IAutoMovieCrowdAgent.IObstacle[] = (
      request.obstacles ?? []
    ).map(
      (o: IAutoMovieMotionHumanObstacle): IAutoMovieCrowdAgent.IObstacle => ({
        footprint: o.footprint,
        ...(o.motion === undefined ? {} : { motion: o.motion }),
      }),
    );
    const pass: IAutoMovieSteerCrowd.IResult = AutoMovieEngineMotionCrowd.steer(
      {
        agents,
        obstacles,
        from: Math.min(request.start, request.until - 1e-3),
        to: request.until,
      },
    );
    const contact: IAutoMovieCrowdAgent.IContact | undefined = pass.contacts[0];
    if (contact !== undefined) {
      const other: string =
        contact.other.kind === "agent"
          ? leaders[contact.other.index]!.subject
          : request.obstacles![contact.other.index]!.subject;
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        performer: leaders[contact.agent]!.subject,
        axis: "crowd",
        value: other,
        reason: `${leaders[contact.agent]!.subject} and ${
          other
        } overlap by ${(contact.depth * 1000).toFixed(0)} mm from ${contact.seconds.toFixed(3)} s; the steering pass keeps people apart by anticipation and does not push them`,
        fix: "thin the crowd, widen the way, or start the members apart",
      });
    }

    // Sample all agents at one film second before seeking to the next.
    // Their trajectory readers share that interpolation of the crowd state.
    const step: number = STEP;
    const count: number = Math.ceil((request.until - request.start) / step);
    const samples: IAutoMovieMotionHumanFormation.ISample[][] = leaders.map(
      (): IAutoMovieMotionHumanFormation.ISample[] => [],
    );
    for (let k: number = 0; k <= count; ++k) {
      const seconds: number = Math.min(request.until, request.start + k * step);
      for (const [a, trajectory] of pass.trajectories.entries()) {
        const p: IAutoMovieVector3 = trajectory.at(seconds).position;
        samples[a]!.push({ seconds, x: p.x, y: 0, z: p.z });
      }
    }
    const frames: IAutoMovieMotionHumanFormationTrajectory[] = samples.map(
      (
        values: IAutoMovieMotionHumanFormation.ISample[],
      ): IAutoMovieMotionHumanFormationTrajectory => ({
        kind: "trajectory",
        samples: values,
      }),
    );
    // The agent of each member, by its index: its own, or its group leader's.
    const byLeader: (number | undefined)[] = new Array<number | undefined>(
      members.length,
    ).fill(undefined);
    for (const [a, m] of leaders.entries()) byLeader[m.index] = a;
    const agentOf: number[] = members.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember): number =>
        byLeader[grouped[m.index]?.members[0] ?? m.index]!,
    );
    return {
      frames: agentOf.map(
        (agent: number): IAutoMovieMotionHumanFormationTrajectory =>
          frames[agent]!,
      ),
      arrivals: agentOf.map(
        (agent: number): number | null => pass.trajectories[agent]!.arrival,
      ),
    };
  }

  /*
   * A member's half breadth at the shoulders: the shoulder joint's half width
   * plus the upper arm's radius, metres.
   * Parameter member: The member.
   * Returns: The half breadth.
   */
  export function half(member: IHalfMember): number {
    return (
      member.body.measure.shoulderHalfWidth + member.body.measure.upperArmRadius
    );
  }

  /** The `body` of `IDesiredMember`. */
  export interface IDesiredMemberBody {
    measure: Pick<IAutoMovieBodyMeasure, "hipHeight">;
  }

  /** The `body` of `IHalfMember`. */
  export interface IHalfMemberBody {
    measure: Pick<
      IAutoMovieBodyMeasure,
      "shoulderHalfWidth" | "upperArmRadius"
    >;
  }
}

/*
 * The alternatives of `DesiredRequest`'s site.
 */
type DesiredRequest = "gait" | "latency" | "flight";
