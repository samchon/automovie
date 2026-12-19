import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLeggedPose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import { compileMotionProgram } from "../internal/motion-compiler/compileMotionProgram";
import { compileHitchPasses } from "../internal/motion-compiler/movement/compileHitchPasses";
import { compileLeggedPoseKeys } from "../internal/motion-compiler/movement/compileLeggedPoseKeys";
import { compileLeggedSpanKeys } from "../internal/motion-compiler/movement/compileLeggedSpanKeys";
import { compileHumanComposition } from "../internal/motion-compiler/composition/compileHumanComposition";
import { compileMotionFilm } from "../internal/motion-compiler/film/compileMotionFilm";

/** Compile reusable motion declarations and bind their live inputs on demand. */
export namespace AutoMovieMotionCompiler {
  /**
   * Expand phase-relative poses or repeated steps into film-time keys.
   * This prepares the declaration only. It does not fit or play the pose.
   */
  export function leggedPose(
    phases: IAutoMovieMotionEquine.IPhases,
    program: IAutoMovieMotionEquine.PoseProgram,
  ): IAutoMovieMotionMovementLeggedPose {
    return compileLeggedPoseKeys(phases, program);
  }

  /**
   * Expand an act laid out over consecutive spans into film-time keys.
   *
   * Each span lasts its seconds or ends a wait after a film second, and each
   * key sits at its share of its span. This prepares the declaration only. It
   * does not fit or play the pose.
   *
   * @param act The subject, the start, the spans and the keys at their shares.
   * @returns The keyed postures, with the act's trajectory when it has one.
   */
  export function leggedSpans(
    act: IAutoMovieMotionEquine.ISpans,
  ): IAutoMovieMotionMovementLeggedPose {
    return compileLeggedSpanKeys(act);
  }

  /**
   * Time a hitch's passes one after another from its start, each taking the
   * same seconds, in the order given.
   *
   * @param paced The rope, its start, the seconds of a pass and the passes.
   * @returns The hitch with each pass's start and end.
   */
  export function hitch(
    paced: IAutoMovieMotionMovementHitch.IPaced,
  ): IAutoMovieMotionMovementHitch {
    return compileHitchPasses(paced);
  }

  /**
   * Admit a forest of data declarations and select ordered dependencies.
   *
   * Shared definition objects are copied once. Each call introduces its own
   * parameter scope. Compilation never invokes a motion law or a live binding.
   *
   * @param program Ordered roots, with the requested slots of each definition.
   * @returns A reusable plan or independent structural findings in source order.
   */
  export function compile(
    program: IAutoMovieMotionProgram,
  ): IAutoMovieResult<IAutoMovieMotionPlan, IAutoMovieMotionProgramError, null> {
    return compileMotionProgram(program);
  }

  /**
   * Prepare the ordered commands of a human action without fitting a pose.
   *
   * Compilation copies plain declaration data in enumerable own property order.
   * Each call of the returned function binds its own context, prepared parts,
   * clocks and phase length overrides. Existing prepared outcomes retain their
   * original identity and findings.
   *
   * @param program The action's clock, base, ordered parts and composition policy.
   * @returns A preparation function reporting invalid references before timing,
   *   timing failures before the base, and any playable prefix on part refusal.
   */
  export function human<Phase extends string, Alias extends string = never>(
    program: IAutoMovieMotionHumanComposition<Phase, Alias>,
  ): (
    context: IAutoMovieMotionHumanActionContext,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ) => IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return compileHumanComposition(program);
  }

  /**
   * Prepare a whole film of people and props once.
   *
   * The compiler gathers every performer, prop, entity and force, places the
   * actions on the film clock and solves what depends on one another together.
   * The playback it returns only reads. An operation without a service is
   * refused by name among the playback's errors, and the rest still plays.
   *
   * @param input The seed, the performers, the props and the composition.
   * @returns The playback of the prepared film.
   * @throws {Error} For structural errors, such as an unknown subject,
   *   colliding entity ids or a declared read cycle.
   */
  export function film(
    input: IAutoMovieMotionHumanPerformance.IInput,
  ): IAutoMovieMotionHumanPlayback {
    return compileMotionFilm(input);
  }
}
