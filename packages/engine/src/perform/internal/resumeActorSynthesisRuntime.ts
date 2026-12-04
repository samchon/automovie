import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieActorContext,
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
} from "@automovie/interface";

export const PREPARE_PREVIOUS_ACTOR_SYNTHESIS: unique symbol = Symbol();

type IReferenceActorSynthesizer = IAutoMovieActionSynthesizer & {
  [PREPARE_PREVIOUS_ACTOR_SYNTHESIS]?: (
    previous: IAutoMovieBeatEndState | null | undefined,
  ) => IAutoMovieActionSynthesizer;
};

/** Let the reference synthesizer bind the shot's verified prior rows once. */
export function bindPreviousActorSynthesis(
  synthesize: IReferenceActorSynthesizer,
  previous: IAutoMovieBeatEndState | null | undefined,
): IAutoMovieActionSynthesizer {
  return synthesize[PREPARE_PREVIOUS_ACTOR_SYNTHESIS]?.(previous) ?? synthesize;
}

/** Index prior rows by node, with a later row winning a duplicate. */
export function indexPreviousActorSynthesis(
  previous: IAutoMovieBeatEndState | null | undefined,
): ReadonlyMap<string, IAutoMovieBeatEndActorState> | undefined {
  if (previous === null || previous === undefined) return undefined;
  const actors: Map<string, IAutoMovieBeatEndActorState> = new Map();
  previous.actors.forEach((actor) => actors.set(actor.node, actor));
  return actors;
}

/** Resume a demanded actor, borrowing its prior articulation when available. */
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
