import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionCrowd,
  AutoMovieCoreMotionTrajectory,
  AutoMovieCoreRandom,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieCrowdAgent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionSpacingAvoiding,
  IAutoMovieResult,
  IAutoMovieSteerCrowd,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareEffect as humanAttributePrepareEffect } from "../../../ensemble/human-attribute/prepareEffect";
import { half as humanCrowdHalf } from "../../../gait-admission/human-crowd/half";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";
import { latency as humanResponseLatency } from "../../../seeded-variation/human-response/latency";
import { resolve as humanSkillResolve } from "../../../striking-timing/human-skill/resolve";
import { prepareGroupDesiredSpeed } from "./prepareGroupDesiredSpeed";

type Ways = IAutoMovieResult<
  ReadonlyMap<string, IAutoMovieMotionHumanFormationTrajectory>,
  IAutoMovieMotionError,
  null
>;

/**
 * Plan people on foot who head for their own goals and avoid one another and
 * the obstacles, by one pass of `AutoMovieCoreMotionCrowd.steer`.
 *
 * The same law as `aae68a6b2c` `human-crowd/steer`: one disc agent per lone
 * member and per set that goes together, led by its first member. A member's
 * disc is its shoulders' half breadth, and a set's disc encloses its members'
 * discs about their centre, their offsets kept in world axes (gdx-ai
 * `6726e34`, `fma/Formation.java`, `updateSlots`). Each agent wants its
 * leader's desired speed (`prepareGroupDesiredSpeed`, in flight by morale)
 * and sets out at `start` plus the leader's response latency when one is
 * declared. In flight the pass takes the declared panic, and each agent's
 * herding share is the declared morale effect. Each way is the pass's state at
 * its own integration knots, so no sampling rate is chosen here. Any
 * overlap the pass reports is refused, with its time and place.
 *
 * @param spacing The members, their goals, pace and window.
 * @param performer The performer a subject names, if any.
 * @returns Each member's way as a trajectory frame by subject, or the
 *   findings.
 */
export function planAvoidingGroup(
  spacing: IAutoMovieMotionSpacingAvoiding,
  performer: (subject: string) => IAutoMovieMotionHumanPerformer | undefined,
): Ways {
  if (!(spacing.end > spacing.start))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "group.spacing.end",
      value: spacing.end,
      reason: "the members need a window that ends after it starts",
      fix: "set end after start",
    });
  const members: IAutoMovieMotionHumanPerformer[] = [];
  for (const { subject } of spacing.members) {
    const found: IAutoMovieMotionHumanPerformer | undefined = performer(subject);
    if (found === undefined || members.includes(found))
      return refuseHumanMotion({
        kind: "participant",
        performer: subject,
        axis: "group.spacing.members",
        value: subject,
        reason:
          found === undefined
            ? `the group names ${subject}, who is not a performer of this performance`
            : `the group names ${subject} twice`,
        fix: "name each performer of the group once",
      });
    members.push(found);
  }

  // Each member's set: its own, or the one it goes together with.
  const sets: Map<string, readonly IAutoMovieMotionHumanPerformer[]> = new Map();
  for (const [index, subjects] of (spacing.together ?? []).entries()) {
    const set: IAutoMovieMotionHumanPerformer[] = [];
    for (const subject of subjects) {
      const member: IAutoMovieMotionHumanPerformer | undefined = members.find(
        (m: IAutoMovieMotionHumanPerformer): boolean => m.subject === subject,
      );
      if (member === undefined || sets.has(subject) || set.includes(member))
        return refuseHumanMotion({
          kind: "parameter",
          axis: `group.spacing.together[${index}]`,
          value: subject,
          reason: "each subject must name one member of the group, in one set",
          fix: "put each member in at most one set",
        });
      set.push(member);
    }
    if (set.length < 2)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `group.spacing.together[${index}]`,
        value: set.length,
        feasible: { kind: "range", minimum: 2, maximum: members.length, unit: "members" },
        reason: "members who go together are two or more",
        fix: "give each set at least two members",
      });
    for (const member of set) sets.set(member.subject, set);
  }

  const desired: (performer: IAutoMovieMotionHumanPerformer) => number =
    prepareGroupDesiredSpeed(spacing.pace, spacing.flight !== undefined);
  const herding: ((value: number | undefined, neutral: number) => number) | undefined =
    spacing.flight === undefined || spacing.pace.effects === undefined
      ? undefined
      : humanAttributePrepareEffect(spacing.pace.effects.morale.herding);
  const goals: ReadonlyMap<string, readonly IAutoMovieVector3[]> = new Map(
    spacing.members.map(({ subject, goals }) => [subject, goals]),
  );

  // One agent per lone member and per set, led by its first member.
  const leaders: IAutoMovieMotionHumanPerformer[] = members.filter(
    (m: IAutoMovieMotionHumanPerformer): boolean =>
      (sets.get(m.subject)?.[0] ?? m) === m,
  );
  const centres: IAutoMovieVector3[] = [];
  const agents: IAutoMovieCrowdAgent[] = [];
  for (const leader of leaders) {
    const set: readonly IAutoMovieMotionHumanPerformer[] =
      sets.get(leader.subject) ?? [leader];
    const at: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      set.reduce(
        (sum: IAutoMovieVector3, m: IAutoMovieMotionHumanPerformer): IAutoMovieVector3 =>
          AutoMovieCoreVector3.add(sum, m.at),
        AutoMovieCoreVector3.create(),
      ),
      1 / set.length,
    );
    let radius: number = 0;
    for (const [i, member] of set.entries()) {
      radius = Math.max(
        radius,
        Math.hypot(member.at.x - at.x, member.at.z - at.z) + humanCrowdHalf(member),
      );
      for (const other of set.slice(0, i)) {
        const depth: number =
          humanCrowdHalf(member) +
          humanCrowdHalf(other) -
          Math.hypot(member.at.x - other.at.x, member.at.z - other.at.z);
        if (depth > AutoMovieCoreFilmTolerance.REFINEMENT)
          return refuseHumanMotion(
            {
              kind: "participant",
              performer: member.subject,
              axis: "group.spacing.together",
              value: other.subject,
              reason: `${member.subject} and ${other.subject} overlap by ${(depth * 1000).toFixed(0)} mm where they stand together`,
              fix: "stand the members of the set farther apart",
            },
            spacing.start,
          );
      }
    }
    const shift: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(at, leader.at);
    const delay: number =
      spacing.latency === undefined
        ? 0
        : humanResponseLatency(
            humanSkillResolve(leader.proficiency, spacing.pace.seed),
            AutoMovieCoreRandom.createRandom(
              AutoMovieCoreRandom.deriveSeed(
                spacing.pace.seed,
                "group",
                leader.subject,
                "latency",
              ),
            ),
            spacing.latency,
            false,
            leader.attributes,
          );
    centres.push(at);
    agents.push({
      at,
      goal: goals
        .get(leader.subject)!
        .map((goal: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieCoreVector3.add(goal, shift),
        ),
      radius,
      speed: desired(leader),
      start: spacing.start + delay,
      ...(herding === undefined
        ? {}
        : { herding: herding(leader.attributes?.morale, 1) }),
    });
  }
  const obstacles: readonly IAutoMovieMotionHumanObstacle[] =
    spacing.obstacles ?? [];
  const step: number = AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
  const pass: IAutoMovieSteerCrowd.IResult = AutoMovieCoreMotionCrowd.steer({
    agents,
    obstacles: obstacles.map(
      (o: IAutoMovieMotionHumanObstacle): IAutoMovieCrowdAgent.IObstacle => ({
        footprint: o.footprint,
        ...(o.motion === undefined ? {} : { motion: o.motion }),
      }),
    ),
    start: spacing.start,
    end: spacing.end,
    step,
    ...(spacing.flight === undefined ? {} : { panic: spacing.flight }),
  });
  if (pass.contacts.length !== 0)
    return {
      success: false,
      value: null,
      errors: pass.contacts.map((contact) => {
        const subject: string = leaders[contact.agent]!.subject;
        const other: string =
          contact.other.kind === "agent"
            ? leaders[contact.other.index]!.subject
            : obstacles[contact.other.index]!.subject;
        return toHumanMotionError(
          {
            kind: "participant",
            performer: subject,
            axis: "group.spacing",
            value: other,
            reason: `${subject} and ${other} overlap by ${(contact.depth * 1000).toFixed(0)} mm from ${contact.time.toFixed(3)} s at consecutive steering knots`,
            fix: "thin the group, widen the way, or start the members apart",
          },
          contact.time,
          pass.trajectories[contact.agent]!.at(contact.time).position,
        );
      }),
    };

  // The pass's own knots, the last at its end.
  const times: number[] = [];
  for (let k: number = 0; spacing.start + k * step < spacing.end; ++k)
    times.push(spacing.start + k * step);
  times.push(spacing.end);
  const ways: Map<string, IAutoMovieMotionHumanFormationTrajectory> = new Map();
  for (const member of members) {
    const leader: IAutoMovieMotionHumanPerformer =
      sets.get(member.subject)?.[0] ?? member;
    const agent: number = leaders.indexOf(leader);
    const centre: IAutoMovieVector3 = centres[agent]!;
    const dx: number = member.at.x - centre.x;
    const dz: number = member.at.z - centre.z;
    ways.set(member.subject, {
      kind: "trajectory",
      samples: times.map((time: number): IAutoMovieMotionHumanFormation.ISample => {
        const { x, z }: IAutoMovieVector3 =
          pass.trajectories[agent]!.at(time).position;
        return { time, x: x + dx, y: member.at.y, z: z + dz };
      }),
    });
  }
  return { success: true, value: ways };
}
