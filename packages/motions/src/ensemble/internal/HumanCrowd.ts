import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionCrowd,
  AutoMovieEngineVector3,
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

import { RUN_GAITS } from "../../internal/gait-admission/RUN_GAITS";
import { WALK_FROUDE } from "../../internal/gait-admission/WALK_FROUDE";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanResponse } from "../../skill/internal/HumanResponse";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { HUMAN_ATTRIBUTE_EFFECT_READERS } from "./HUMAN_ATTRIBUTE_EFFECT_READERS";
import { HumanAttribute } from "./HumanAttribute";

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
    const { fluctuation, pace, speed: moraleSpeed } = HUMAN_ATTRIBUTE_EFFECT_READERS;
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
   * grid. A group translates its authored marks along its leader's route. The
   * steering disc encloses all of its members' shoulder discs.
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
    const groups: ReadonlyMap<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> =
      groupMembers(members, request.groups ?? []);

    const desire: ReturnType<typeof prepareDesired> = prepareDesired(
      ensemble,
      request,
    );
    const { herding } = HUMAN_ATTRIBUTE_EFFECT_READERS;

    // One agent per lone member and per group, led by its first member.
    const leaders: IAutoMovieMotionHumanEnsemble.IMember[] = members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        (groups.get(m.index)?.[0]?.index ?? m.index) === m.index,
    );
    const placement: ICrowdPlacement[] = leaders.map(
      (leader: IAutoMovieMotionHumanEnsemble.IMember): ICrowdPlacement =>
        prepareCrowdPlacement(groups.get(leader.index) ?? [leader]),
    );
    const agents: IAutoMovieCrowdAgent[] = leaders.map(
      (m: IAutoMovieMotionHumanEnsemble.IMember, i: number): IAutoMovieCrowdAgent => {
        const { at, radius }: ICrowdPlacement = placement[i]!;
        const goal: ReturnType<IAutoMovieMotionHumanCrowd.IRequest["goals"]> = request.goals(m);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at, m.place.at);
        const { speed, delay }: IAutoMovieMotionHumanCrowd.IDesired = desire(m);
        return {
          at,
          goal: "x" in goal
            ? AutoMovieEngineVector3.add(goal, shift)
            : goal.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
                AutoMovieEngineVector3.add(point, shift),
              ),
          radius,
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
        start: Math.min(request.start, request.end - 1e-3),
        end: request.end,
        ...(request.panic === undefined ? {} : { panic: request.panic }),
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
        } overlap by ${(contact.depth * 1000).toFixed(0)} mm from ${contact.time.toFixed(3)} s at consecutive steering knots`,
        fix: "thin the crowd, widen the way, or start the members apart",
      });
    }

    // Sample all agents at one film second before seeking to the next.
    // Their trajectory readers share that interpolation of the crowd state.
    const step: number = STEP;
    const count: number = Math.ceil((request.end - request.start) / step);
    const samples: IAutoMovieMotionHumanFormation.ISample[][] = leaders.map(
      (): IAutoMovieMotionHumanFormation.ISample[] => [],
    );
    for (let k: number = 0; k <= count; ++k) {
      const t: number = Math.min(request.end, request.start + k * step);
      for (const [a, trajectory] of pass.trajectories.entries()) {
        const p: IAutoMovieVector3 = trajectory.at(t).position;
        samples[a]!.push({ time: t, x: p.x, y: 0, z: p.z });
      }
    }
    // The agent of each member, by its index: its own, or its group leader's.
    const byLeader: (number | undefined)[] = new Array<number | undefined>(
      members.length,
    ).fill(undefined);
    for (const [a, m] of leaders.entries()) byLeader[m.index] = a;
    return {
      trajectories: members.map(
        (member: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieMotionHumanCrowd.ITrajectory => {
          const agent: number = byLeader[groups.get(member.index)?.[0]?.index ?? member.index]!;
          const origin: IAutoMovieVector3 = placement[agent]!.at;
          const dx: number = member.place.at.x - origin.x;
          const dz: number = member.place.at.z - origin.z;
          const frame: IAutoMovieMotionHumanFormationTrajectory = {
            kind: "trajectory",
            samples: groups.has(member.index)
              ? samples[agent]!.map(
                  ({ time, x, y, z }): IAutoMovieMotionHumanFormation.ISample => ({
                    time,
                    x: x + dx,
                    y,
                    z: z + dz,
                  }),
                )
              : samples[agent]!,
          };
          return { frame, arrival: pass.trajectories[agent]!.arrival };
        },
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

/** Resolve each group once and reject ambiguous or unknown member references. */
function groupMembers(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
  authored: readonly IAutoMovieMotionHumanEnsemble.IGroup[],
): ReadonlyMap<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> {
  const assigned: Map<number, readonly IAutoMovieMotionHumanEnsemble.IMember[]> = new Map();
  for (const [group, { members: indices }] of authored.entries()) {
    const placed: IAutoMovieMotionHumanEnsemble.IMember[] = [];
    for (const index of indices) {
      const member: IAutoMovieMotionHumanEnsemble.IMember | undefined = members[index];
      if (member === undefined || assigned.has(index))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `groups[${group}].members`,
          value: index,
          reason: "each index must name one unique member of the ensemble",
          fix: "assign each member to at most one group",
        });
      placed.push(member);
      assigned.set(index, placed);
    }
    if (placed.length < 2)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `groups[${group}].members`,
        value: placed.length,
        feasible: { kind: "range", minimum: 2, maximum: members.length, unit: "members" },
        reason: "a walking group needs two or more members",
        fix: "give each walking group at least two distinct members",
      });
  }
  return assigned;
}

/** The centre and shoulder envelope represented by a single steering agent. */
interface ICrowdPlacement {
  at: IAutoMovieVector3;
  radius: number;
}

/** Prepare the fixed world offsets of an authored group on level ground.
 *
 * gdx-ai 6726e34, `fma/Formation.java`, `updateSlots`: place local slots on a
 * moving anchor. The crowd station translates its offsets in a fixed world
 * orientation, so the authored opening marks and separation persist.
 */
function prepareCrowdPlacement(
  members: readonly IAutoMovieMotionHumanEnsemble.IMember[],
): ICrowdPlacement {
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    members.reduce(
      (sum: IAutoMovieVector3, member: IAutoMovieMotionHumanEnsemble.IMember): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(sum, member.place.at),
      AutoMovieEngineVector3.create(),
    ),
    1 / members.length,
  );
  const radii: readonly number[] = members.map(HumanCrowd.half);
  let radius: number = 0;
  for (const [i, member] of members.entries()) {
    const { x, z }: IAutoMovieVector3 = member.place.at;
    radius = Math.max(radius, Math.hypot(x - at.x, z - at.z) + radii[i]!);
    for (let j: number = 0; j < i; ++j) {
      const other: IAutoMovieMotionHumanEnsemble.IMember = members[j]!;
      const depth: number = radii[i]! + radii[j]! - Math.hypot(
        x - other.place.at.x, z - other.place.at.z,
      );
      if (depth > AutoMovieEngineFilmTolerance.REFINEMENT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "participant",
          performer: member.subject,
          axis: "crowd",
          value: other.subject,
          reason: `${member.subject} and ${other.subject} overlap by ${(depth * 1000).toFixed(0)} mm in their group marks`,
          fix: "increase the spacing between the members' opening marks",
        });
    }
  }
  return { at, radius };
}

/*
 * The alternatives of `DesiredRequest`'s site.
 */
type DesiredRequest = "gait" | "latency" | "flight";
