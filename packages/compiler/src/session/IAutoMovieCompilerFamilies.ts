import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerParts,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";

/**
 * The families of operations of a session.
 *
 * This is their only list. A session, its views and its pins offer whatever stands here,
 * and `productionServices` states who installs each one.
 */
export interface IAutoMovieCompilerFamilies {
  /** Static geometry, anatomy and rig data. */
  readonly model: IAutoMovieCompilerModel;

  /** Reusable part-model definitions, pose readers, playback and appearances. */
  readonly parts: IAutoMovieCompilerParts;

  /** Placements and their relations in space. */
  readonly environment: IAutoMovieCompilerEnvironment;

  /** What a picture needs beside a played motion. */
  readonly motion: IAutoMovieCompilerMotion;

  /** Stagings and the motion that is played of them. */
  readonly staging: IAutoMovieCompilerStaging;

  /** Shots, edits and deliveries. */
  readonly film: IAutoMovieCompilerFilm;
}
