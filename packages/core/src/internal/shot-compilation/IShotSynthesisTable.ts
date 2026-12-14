import type {
  IAutoMovieActionCall,
  IAutoMovieMotion,
} from "@automovie/interface";

/**
 * A shot's prepared synthesis: each performed action's motion per actor, or
 * null where the synthesizer has none, filled once by the stage that admits
 * or creates the action.
 */
export type IShotSynthesisTable = Map<
  IAutoMovieActionCall,
  ReadonlyMap<string, IAutoMovieMotion | null>
>;
