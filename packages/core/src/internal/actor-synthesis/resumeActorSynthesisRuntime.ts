import type {
  IAutoMovieActorContext,
  IAutoMovieBeatEndActorState,
} from "@automovie/interface";

/** Resume the carried articulation and heading when a prior row exists. */
export function resumeActorSynthesisRuntime(
  context: IAutoMovieActorContext,
  previous: IAutoMovieBeatEndActorState | undefined,
): IAutoMovieActorContext {
  if (previous === undefined) return context;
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
