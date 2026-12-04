import {
  AutoMovieEngineRandom,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrowd,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieRandom,
  IAutoMovieScheduleCue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanCrowd } from "../ensemble/internal/HumanCrowd";
import { HumanEnsemble } from "../ensemble/internal/HumanEnsemble";
import { HumanEnsembleMembers } from "../ensemble/internal/HumanEnsembleMembers";
import { HumanFormation } from "../ensemble/internal/HumanFormation";
import { HumanManoeuvre } from "../ensemble/internal/HumanManoeuvre";
import { humanQueueMarks } from "../ensemble/internal/humanQueueMarks";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanCue } from "../perform/AutoMovieMotionHumanCue";

/**
 * Moves many people together: formations, drill manoeuvres, crowds, queues,
 * stadium waves and applause.
 */
export namespace AutoMovieMotionHumanGroup {
  /**
   * Resolve a group's members: their bodies, roles, places and proficiency.
   *
   * Call it first; every other command here reads its result. For one performer's
   * starting marks use `AutoMovieMotionHumanFrame.formation`.
   *
   * Members come out in index order, and the same input gives the same members.
   * The seed draws attributes, roles and bodies, and changes no count.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`.
   *
   * @param input The group: its count, bodies, roles and formation.
   * @param read Reads a guide's place; required by a formation on a guide.
   * @returns The group.
   * @throws {AutoMovieMotionHumanRefusal} If the count, body pool, placement,
   *   distribution or role allocation cannot supply the requested members.
   */
  export function create(
    input: IAutoMovieMotionHumanEnsemble.IInput,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    return HumanEnsembleMembers.resolve(input, read);
  }

  /**
   * Read a group's members as the performers of a performance.
   *
   * Use it once, when the performance is built. A member drawn as part of a distant
   * population is left out. No refusal; skill and seed change nothing.
   *
   * Modeled on gdx-ai `6726e34`, `fma/FormationMember.java`.
   *
   * @param ensemble The group, from `create`.
   * @returns The performers, in member order.
   */
  export function performers(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  ): IAutoMovieMotionHumanPerformer[] {
    return HumanEnsemble.performers(ensemble);
  }

  /**
   * Read a member's moving place in a formation, for `station` of
   * `AutoMovieMotionHumanBase.travel`.
   *
   * Use it for marches and processions, where a walker fits their steps to a moving
   * place. For a change of formation use `manoeuvre`. Skill and seed change nothing.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`: slot locations from the
   * anchor.
   *
   * @param props The group, the member, the formation and its end.
   * @returns The station.
   * @throws {AutoMovieMotionHumanRefusal} `participant` on `member` without a place
   *   in the formation: give it one; `parameter` on `formation` when the group has
   *   none: pass one.
   */
  export function station(
    props: IAutoMovieMotionHumanGroup.IStationProps,
  ): IAutoMovieMotionHumanFormation.IStation {
    const { ensemble, member, end } = props;
    const formation: IAutoMovieMotionHumanFormation | undefined =
      props.formation ?? ensemble.input.formation;
    if (formation === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "formation",
        value: formation,
        reason: "the member has no formation to keep",
        fix: "give a formation or create a group with one",
      });
    if (
      ensemble.members[member.index]?.subject !== member.subject ||
      member.index >= HumanFormation.count(formation)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "member",
        value: member.subject,
        reason: "the member has no slot in this group's formation",
        fix: "give a group member and a formation with its slot",
      });
    return HumanEnsemble.station(ensemble, member, formation, end);
  }

  /**
   * Plan each member's move from one formation to another.
   *
   * Use it for a wheel, a deployment, opening ranks or a free change. Each part
   * gives a member's slot, delay, path, heading and station. No two members cross
   * one point at once. Skill and seed change nothing.
   *
   * Modeled on gdx-ai `6726e34`, `fma/SlotAssignmentStrategy.java`.
   *
   * @param ensemble The group, from `create`.
   * @param props The two formations, the rule, the cue and the gait.
   * @returns The parts, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` with another count:
   *   match it; `parameter` on `rule` two members cannot walk without crossing: use
   *   another rule.
   */
  export function manoeuvre(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    props: IAutoMovieMotionHumanManoeuvre,
  ): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
    const count: number = ensemble.members.length;
    for (const axis of ["from", "to"] as const) {
      const slots: number = HumanFormation.count(props[axis]);
      if (slots !== count)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value: slots,
          feasible: { kind: "range", minimum: count, maximum: count, unit: "slots" },
          reason: "each member needs one slot in both formations",
          fix: "give a slot for each member",
        });
    }
    return HumanManoeuvre.plan(ensemble, props);
  }

  /**
   * Steer members to their goals around one another and fixed obstacles.
   *
   * Use it for milling and walking groups. For members in ranks use `station`
   * or `manoeuvre`. Use each returned frame as a travel station. An authored
   * panic profile adds planar compression and slip damping while steering
   * individual shoulder discs. Persistent proxy overlap refuses travel.
   * Clustered members follow the first member's goals and keep their authored
   * spacing in world axes. Each frame starts at its own member's mark.
   *
   * Skill and attributes set each member's speed and reaction; the seed varies both.
   *
   * Modeled on RVO2 `662cbf7`, `src/RVOSimulator.h`. Source: Helbing, Farkas and
   * Vicsek 2000 (escape panic).
   *
   * @param props The group, goals, gait, window, mood, obstacles and optional
   *   pressure law for panic.
   * @returns The frames and arrivals, or why it cannot be steered: `parameter` on
   *   `goals` without a list for each member, `end` not after `start`, invalid
   *   group membership, or the shared crowd planner's contact refusal.
   */
  export function crowd(
    props: IAutoMovieMotionHumanGroup.ICrowd,
  ): IAutoMovieMotionHumanGroup.ICrowdResult {
    if (props.end <= props.start)
      return {
        success: false,
        kind: "parameter",
        axis: "end",
        value: props.end,
        feasible: { kind: "range", minimum: props.start, maximum: Infinity, unit: "s", open: "minimum" },
        reason: "steering needs a positive time window",
        fix: "end the pass after its start",
      };
    if (
      props.goals.length !== props.ensemble.members.length ||
      props.ensemble.members.some((member): boolean => !props.goals[member.index]?.length)
    )
      return {
        success: false,
        kind: "parameter",
        axis: "goals",
        value: props.goals,
        feasible: null,
        reason: "every member needs a nonempty goal list",
        fix: "give each member one or more goals, in member order",
      };
    const { mood, panic }: IAutoMovieMotionHumanGroup.ICrowd = props;
    if (mood === "panic" && panic === undefined)
      return {
        success: false,
        kind: "parameter",
        axis: "mood",
        value: mood,
        feasible: { kind: "alternatives", values: ["calm"] },
        reason: "panic needs an authored shoulder-disc response",
        fix: "give the pressure law in panic or use calm steering",
      };
    if (panic !== undefined && mood !== "panic")
      return {
        success: false,
        kind: "parameter",
        axis: "mood",
        value: mood,
        feasible: { kind: "alternatives", values: ["panic"] },
        reason: "a pressure law needs panic steering",
        fix: "set mood to panic or omit the pressure law",
      };
    if (panic !== undefined && (props.groups?.length ?? 0) > 0)
      return {
        success: false,
        kind: "parameter",
        axis: "groups",
        value: props.groups,
        feasible: null,
        reason: "a pressure law needs one steering disc per member",
        fix: "omit groups when steering with a pressure law",
      };
    const request: IAutoMovieMotionHumanCrowd.IRequest = {
      goals: (member: IAutoMovieMotionHumanEnsemble.IMember): readonly IAutoMovieVector3[] =>
        props.goals[member.index]!,
      gait: props.gait,
      start: props.start,
      end: props.end,
      ...(props.latency === undefined ? {} : { latency: props.latency }),
      ...(props.obstacles === undefined ? {} : { obstacles: props.obstacles }),
      ...(props.groups === undefined ? {} : { groups: props.groups }),
      ...(panic === undefined ? {} : { panic }),
    };
    try {
      if (panic !== undefined) {
        AutoMovieMotionHumanRefusal.Bound.least(
          "panic.body",
          panic.body,
          0,
          "s^-2",
        );
        AutoMovieMotionHumanRefusal.Bound.least(
          "panic.friction",
          panic.friction,
          0,
          "(m s)^-1",
        );
        AutoMovieMotionHumanRefusal.Bound.above(
          "panic.speed",
          panic.speed,
          0,
          "m/s",
        );
      }
      return { success: true, ...HumanCrowd.steer(props.ensemble, request) };
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Advance a queue: the head leaves for the exit and each other member steps up
   * into the place ahead.
   *
   * Use it for ticket lines, boarding and counters. Call it again for the next head.
   * Each move gives its start, path and heading. A follower's cue includes
   * the preceding walk's nominal duration and the authored wait.
   *
   * Modeled on gdx-ai `6726e34`, `fma/BoundedSlotAssignmentStrategy.java`.
   *
   * @param props The group, exit, time and delay.
   * @returns The moves, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `participant` on `ensemble` without
   *   members: create it with one; `parameter` on `delay` below 0: give 0 or more.
   */
  export function queue(
    props: IAutoMovieMotionHumanGroup.IQueue,
  ): readonly IAutoMovieMotionHumanGroup.IMove[] {
    const members: readonly IAutoMovieMotionHumanEnsemble.IMember[] =
      props.ensemble.members;
    const marks: number[] = humanQueueMarks(members, props);
    const origin: IAutoMovieVector3 = members[0]!.place.at;
    const exit: IAutoMovieVector3 = props.exit;
    const distance: number = Math.hypot(exit.x - origin.x, exit.z - origin.z);
    const facing: number =
      (Math.atan2(exit.x - origin.x, exit.z - origin.z) * 180) / Math.PI;
    const desired = HumanCrowd.prepareDesired(props.ensemble, { gait: "walk" });
    let time: number = props.time;
    return members.map(
      (
        member: IAutoMovieMotionHumanEnsemble.IMember,
        rank: number,
      ): IAutoMovieMotionHumanGroup.IMove => {
        const ahead: IAutoMovieMotionHumanEnsemble.IMember | undefined =
          members[rank - 1];
        const move: IAutoMovieMotionHumanGroup.IMove = {
          member: member.index,
          time,
          path: [member.place.at, ahead?.place.at ?? exit],
          facing,
        };
        time +=
          ((marks[rank - 1] ?? distance) - marks[rank]!) / desired(member).speed +
          (props.delay ?? 0);
        return move;
      },
    );
  }

  /**
   * Time a stadium wave: when each seated member rises, peaks and sits.
   *
   * The wave reaches each seat at its projected distance along `direction`
   * divided by `speed`. Seats at or behind `from` rise at `time`. Peak comes
   * halfway through the `width / speed` interval. Use these three marks to
   * cue each member's rise, raised pose and return to its seat.
   *
   * @see {@link https://arxiv.org/abs/cond-mat/0210073 | Farkas, Helbing and Vicsek (2002), stadium wave speed and width}
   *
   * @param props The group, from, direction, time, speed and width.
   * @returns The members' parts, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `speed` or `width`
   *   outside their positive finite ranges.
   */
  export function wave(
    props: IAutoMovieMotionHumanGroup.IWave,
  ): readonly IAutoMovieMotionHumanGroup.IRaised[] {
    const speed: number = AutoMovieMotionHumanRefusal.Bound.within(
      "speed",
      props.speed ?? 12,
      0,
      Infinity,
      "m/s",
      "both",
    );
    const width: number = AutoMovieMotionHumanRefusal.Bound.within(
      "width",
      props.width ?? 9,
      0,
      Infinity,
      "m",
      "both",
    );
    const duration: number = width / speed;
    const midpoint: number = duration / 2;
    return props.ensemble.members.map(
      (
        member: IAutoMovieMotionHumanEnsemble.IMember,
      ): IAutoMovieMotionHumanGroup.IRaised => {
        const distance: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(member.place.at, props.from),
          props.direction,
        );
        const rise: number = props.time + Math.max(0, distance) / speed;
        return {
          member: member.index,
          rise,
          peak: rise + midpoint,
          down: rise + duration,
        };
      },
    );
  }

  /**
   * Time every member's claps, alone or falling into step.
   *
   * `sync` gives each member its seeded chance of joining the shared 2 Hz
   * beat. The others draw independent rates from 3.6 to 4.4 Hz and start
   * within one clap period. Member zero always starts at `start`. Claps can
   * land on `start` and must precede `end`.
   *
   * @see {@link https://arxiv.org/abs/cond-mat/0006423 | Neda et al. (2000), period doubling in rhythmic applause}
   *
   * @param props The group, window and synchrony.
   * @returns The members' claps, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `sync` outside [0, 1],
   *   `start` outside finite film seconds or `end` outside finite seconds after `start`.
   * @throws {Error} If the cue count exceeds array capacity.
   */
  export function applause(
    props: IAutoMovieMotionHumanGroup.IApplause,
  ): readonly IAutoMovieMotionHumanGroup.IClaps[] {
    const { ensemble, start, end }: IAutoMovieMotionHumanGroup.IApplause = props;
    const sync: number = AutoMovieMotionHumanRefusal.Bound.within(
      "sync",
      props.sync ?? 0,
      0,
      1,
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "start",
      start,
      -Infinity,
      Infinity,
      "s",
      "both",
    );
    AutoMovieMotionHumanRefusal.Bound.within(
      "end",
      end,
      start,
      Infinity,
      "s",
      "both",
    );
    const locked: boolean[] = ensemble.members.map(
      (member: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        sync === 1 ||
        (sync > 0 && applauseDraw(ensemble, member, "join").float(0) < sync),
    );
    const beat: readonly number[] = locked.includes(true)
      ? clapTimes(start, end, 2)
      : [];
    return ensemble.members.map(
      (
        member: IAutoMovieMotionHumanEnsemble.IMember,
        index: number,
      ): IAutoMovieMotionHumanGroup.IClaps => {
        if (locked[index]) return { member: member.index, claps: beat };
        const draw: IAutoMovieRandom = applauseDraw(ensemble, member, "solo");
        // Neda et al., Fig. 3, centre near 4 Hz. The spread is provisional.
        const rate: number = 3.6 + 0.8 * draw.float(0);
        const first: number =
          member.index === 0 ? start : start + draw.float(1) / rate;
        return { member: member.index, claps: clapTimes(first, end, rate) };
      },
    );
  }
}

/** Independent applause draws, keyed by member and decision. */
function applauseDraw(
  ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  member: IAutoMovieMotionHumanEnsemble.IMember,
  decision: "join" | "solo",
): IAutoMovieRandom {
  return AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(
      ensemble.input.seed,
      member.subject,
      "applause",
      decision,
    ),
  );
}

/** Read the claps of one fixed tempo up to the exclusive end. */
function clapTimes(first: number, end: number, rate: number): number[] {
  if (first >= end) return [];
  const cues: IAutoMovieScheduleCue[] = AutoMovieMotionHumanCue.beats({
    start: first,
    bpm: rate * 60,
    count: Math.ceil((end - first) * rate),
  });
  const claps: number[] = [];
  for (const cue of cues)
    if (cue.name === "beat" && cue.time < end) claps.push(cue.time);
  return claps;
}
