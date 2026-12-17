import type { IAutoMovieConstructionSeed } from "@automovie/interface";

import type {
  IAutoMovieHumanF1NativeRoot,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeRoot";

/*
 * The seeds of the native path's dependent cutters (the nostrils, cut from the nose) once their root or source has changed. A literal
 * unchanged root keeps its original search. Otherwise the cutter is seeded where its declared seed line enters its host's source,
 * derived from both sources (`AutoMovieHumanNativeRadialContact`).
 */
/**
 * One emitted seed and detached observations of the input prior's source scope.
 */
export interface IHumanF1RootContact {
  /**
   * Closed existing engine search/point input, with one mm-to-m conversion.
   */
  seed: IAutoMovieConstructionSeed;
  /**
   * Source-addressed observations, not proof that Newton finds a contact.
   */
  observation: IAutoMovieHumanF1NativeRoot.ISeedTransport;
}
