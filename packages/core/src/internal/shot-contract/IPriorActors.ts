import { IAutoMovieBeatEndActorState } from "@automovie/interface";

/**
 * Prior beat state per actor node, read once for every resume step.
 */
export type IPriorActors = ReadonlyMap<string, IAutoMovieBeatEndActorState>;
