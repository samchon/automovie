import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieMotionHumanPerformer,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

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
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `count` below 1 or on
   *   `roles` that outnumber it: raise the count; `participant` on `formation` for
   *   a guide without `read`: pass it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function create(
    input: IAutoMovieMotionHumanEnsemble.IInput,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.create",
      [input, read],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function performers(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  ): IAutoMovieMotionHumanPerformer[] {
    // Calls nothing in the engine.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.performers",
      [ensemble],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function station(
    props: IAutoMovieMotionHumanGroup.IStationProps,
  ): IAutoMovieMotionHumanFormation.IStation {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.station",
      [props],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function manoeuvre(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    props: IAutoMovieMotionHumanManoeuvre,
  ): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.manoeuvre",
      [ensemble, props],
    );
  }

  /**
   * Steer members to their goals around one another and fixed obstacles.
   *
   * Use it for milling, evacuations, riots and fleeing crowds. For members in ranks
   * use `station` or `manoeuvre`. A goal list may come from a route around a set.
   *
   * `calm` keeps each body outside the others' space. `panic` lets bodies press and
   * push at an exit, with the forces that arch and jam it. Give each member its
   * frame as the formation its travel follows.
   *
   * Skill and attributes set each member's speed and reaction; the seed varies both.
   *
   * Modeled on RVO2 `662cbf7`, `src/RVOSimulator.h`. Source: Helbing, Farkas and
   * Vicsek 2000 (escape panic).
   *
   * @param props The group, goals, gait, window, mood and obstacles.
   * @returns The frames and arrivals, or why it cannot be steered: `parameter` on
   *   `goals` without a list for each member or on `until` not after `start`, or
   *   `reach` on `goals[i]` inside an obstacle.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function crowd(
    props: IAutoMovieMotionHumanGroup.ICrowd,
  ): IAutoMovieMotionHumanGroup.ICrowdResult {
    // Calls AutoMovieEngineMotionCrowd.steer and the engine's escape-panic forces.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.crowd",
      [props],
    );
  }

  /**
   * Advance a queue: the head leaves for the exit and each other member steps up
   * into the place ahead.
   *
   * Use it for ticket lines, boarding and counters. Call it again for the next head.
   * Each move gives a member's start, path and heading for its travel. Skill and
   * seed vary each member's start after the wait.
   *
   * Modeled on gdx-ai `6726e34`, `fma/BoundedSlotAssignmentStrategy.java`.
   *
   * @param props The group, exit, second and wait.
   * @returns The moves, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `participant` on `ensemble` without
   *   members: create it with one; `parameter` on `wait` below 0: give 0 or more.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function queue(
    props: IAutoMovieMotionHumanGroup.IQueue,
  ): readonly IAutoMovieMotionHumanGroup.IMove[] {
    // Calls AutoMovieEngineMotionCrowd.steer.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.queue",
      [props],
    );
  }

  /**
   * Time a stadium wave: when each seated member rises, peaks and sits.
   *
   * Give the seconds to each member's own stand and sit. The wave reaches a member
   * at its distance along `direction` over `speed`, and passes in `width / speed`.
   * Skill and seed change nothing.
   *
   * Source: Farkas, Helbing and Vicsek 2002 (Nature 419:131). No licensed open
   * source times one.
   *
   * @param props The group, start, direction, second, speed and width.
   * @returns The members' parts, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `speed` or `width` not
   *   positive: give a positive one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wave(
    props: IAutoMovieMotionHumanGroup.IWave,
  ): readonly IAutoMovieMotionHumanGroup.IRaised[] {
    // Calls nothing in the engine: distance over speed.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.wave",
      [props],
    );
  }

  /**
   * Time every member's claps, alone or falling into step.
   *
   * Give each member's seconds to its own clapping strokes. Members in step clap
   * together at half the rate of members clapping alone. The seed draws each
   * member's own rate and start; skill changes nothing.
   *
   * Source: Néda, Ravasz, Brechet, Vicsek and Barabási 2000 (Nature 403:849). No
   * licensed open source times one.
   *
   * @param props The group, window and synchrony.
   * @returns The members' claps, in member order.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `sync` outside 0 to 1:
   *   give one inside; `parameter` on `until` not after `from`: end it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function applause(
    props: IAutoMovieMotionHumanGroup.IApplause,
  ): readonly IAutoMovieMotionHumanGroup.IClaps[] {
    // Calls AutoMovieEngineMotionOscillator.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.applause",
      [props],
    );
  }
}
