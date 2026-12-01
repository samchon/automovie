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
   * Resolve a group's members, bodies, roles and places from its input and seed.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`.
   *
   * @param input The group.
   * @param read Reads a guide's place; required by a guided formation.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function create(
    input: IAutoMovieMotionHumanEnsemble.IInput,
    read?: IAutoMovieMotionHumanFormation.Reader,
  ): IAutoMovieMotionHumanEnsemble.IEnsemble {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.create",
      "human-primitives",
      [input, read],
    );
  }

  /**
   * Read the group's members as performers of a performance.
   *
   * Modeled on gdx-ai `6726e34`, `fma/FormationMember.java`.
   *
   * @param ensemble The group.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function performers(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  ): IAutoMovieMotionHumanPerformer[] {
    // Calls nothing in the engine.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.performers",
      "human-primitives",
      [ensemble],
    );
  }

  /**
   * Read a member's moving place in a formation, for a travel's `station`.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`: slot locations from the anchor.
   *
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function station(
    props: IAutoMovieMotionHumanGroup.IStationProps,
  ): IAutoMovieMotionHumanFormation.IStation {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.station",
      "human-primitives",
      [props],
    );
  }

  /**
   * Plan each member's move from one formation to another, as a drill wheel or deployment.
   *
   * Modeled on gdx-ai `6726e34`, `fma/SlotAssignmentStrategy.java`.
   *
   * @param ensemble The ensemble.
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function manoeuvre(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    props: IAutoMovieMotionHumanManoeuvre,
  ): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
    // Calls AutoMovieEnginePopulationFormation.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.manoeuvre",
      "human-primitives",
      [ensemble, props],
    );
  }

  /**
   * Steer members to goals around one another and obstacles, calm or in panic.
   *
   * Modeled on RVO2 `662cbf7`, `src/RVOSimulator.h`.
   *
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function crowd(
    props: IAutoMovieMotionHumanGroup.ICrowd,
  ): IAutoMovieMotionHumanGroup.ICrowdResult {
    // Calls AutoMovieEngineMotionCrowd.steer and the engine's escape-panic forces.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.crowd",
      "human-primitives",
      [props],
    );
  }

  /**
   * Advance a queue: the head leaves and each other member steps up in turn.
   *
   * Modeled on gdx-ai `6726e34`, `fma/BoundedSlotAssignmentStrategy.java`.
   *
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function queue(
    props: IAutoMovieMotionHumanGroup.IQueue,
  ): readonly IAutoMovieMotionHumanGroup.IMove[] {
    // Calls AutoMovieEngineMotionCrowd.steer.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.queue",
      "human-primitives",
      [props],
    );
  }

  /**
   * Time a stadium wave: each member's film seconds of rising, peak and sitting.
   *
   * Modeled on Farkas, Helbing and Vicsek 2002 (Nature 419:131); no licensed open source times one.
   *
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wave(
    props: IAutoMovieMotionHumanGroup.IWave,
  ): readonly IAutoMovieMotionHumanGroup.IRaised[] {
    // Calls nothing in the engine: distance over speed.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.wave",
      "human-primitives",
      [props],
    );
  }

  /**
   * Time every member's claps, in film seconds, alone or falling into step.
   *
   * Modeled on Néda et al. 2000 (Nature 403:849); no licensed open source times one.
   *
   * @param props The inputs.
   * @returns The result.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function applause(
    props: IAutoMovieMotionHumanGroup.IApplause,
  ): readonly IAutoMovieMotionHumanGroup.IClaps[] {
    // Calls AutoMovieEngineMotionOscillator.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanGroup.applause",
      "human-primitives",
      [props],
    );
  }
}
