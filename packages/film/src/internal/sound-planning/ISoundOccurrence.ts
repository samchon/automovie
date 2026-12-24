import type {
  IAutoMovieConstraintError,
  IAutoMovieEventSound,
  IAutoMovieResult,
  IAutoMovieShotEventContract,
} from "@automovie/interface";

import type { IReadSoundOccurrence } from "./IReadSoundOccurrence";

/** One audible instant of a shot, which an event states, before it is placed on the film. */
export interface ISoundOccurrence {
  /** Id of the event, unique within the shot. */
  id: string;

  /** Procedural sound family. */
  kind: IAutoMovieShotEventContract["kind"];

  /** The sound that the event declares for itself. */
  sound?: IAutoMovieEventSound | undefined;

  /** Shot-local second. */
  time: number;

  /** Source address inside the prepared shot. */
  path: string;

  /** Derive the source mass and contact, once an entry plays the instant. */
  read: () => IAutoMovieResult<IReadSoundOccurrence, IAutoMovieConstraintError, null>;
}
