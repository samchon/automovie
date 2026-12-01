import type {
  IAutoMovieActorContext,
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
  IAutoMovieResumeActorSynthesisRuntime,
} from "@automovie/interface";

/*
 * Build an action's staged nodes from a verified previous beat, when supplied.
 * Carried pose, facing, root position and gait phase replace the staged values;
 * horizontal speed below 1e-6 m/s keeps the authored speed. Nested pose data are
 * borrowed.
 */
export function resumeActorSynthesisRuntime(
  staged: readonly IAutoMovieResumeActorSynthesisRuntime.IStaged[],
  previous: IAutoMovieBeatEndState | null | undefined,
): IAutoMovieResumeActorSynthesisRuntime.IResult {
  if (previous === null || previous === undefined) return staged;
  return staged.map(
    (
      one: IAutoMovieResumeActorSynthesisRuntime.IStaged,
    ): IAutoMovieResumeActorSynthesisRuntime.IStaged => {
      // The previous beat's authored ids resolve once, to the staged nodes.
      const state: IAutoMovieBeatEndActorState | undefined =
        previous.actors.reduce<IAutoMovieBeatEndActorState | undefined>(
          (
            last: IAutoMovieBeatEndActorState | undefined,
            actor: IAutoMovieBeatEndActorState,
          ): IAutoMovieBeatEndActorState | undefined =>
            actor.node === one.node ? actor : last,
          undefined,
        );
      if (state === undefined) return one;
      return {
        node: one.node,
        position: one.position === null ? null : state.transform.translation,
        context:
          one.context === null ? null : resumeActorContext(one.context, state),
      };
    },
  );
}

function resumeActorContext(
  context: IAutoMovieActorContext,
  previous: IAutoMovieBeatEndActorState,
): IAutoMovieActorContext {
  const carriedSpeed: number =
    previous.rootVelocity === null
      ? 0
      : Math.hypot(previous.rootVelocity.x, previous.rootVelocity.z);
  return {
    ...context,
    position: previous.transform.translation,
    facingDeg:
      (Math.atan2(previous.facing.x, previous.facing.z) * 180) / Math.PI,
    gaitPhase: previous.gaitPhase,
    gaitPeriod: previous.gaitPeriod,
    speed: carriedSpeed > 1e-6 ? carriedSpeed : context.speed,
    restPose: previous.pose ?? context.restPose,
  };
}
