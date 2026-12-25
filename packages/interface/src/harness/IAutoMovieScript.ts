import type { IAutoMovieBeat } from "./IAutoMovieBeat";
import type { IAutoMovieScriptNode } from "./IAutoMovieScriptNode";

/**
 * The script: the plan every later stage works from: the ordered beats that each
 * shot realizes.
 *
 * Stages join on beat ids, so no id repeats, also without regard to case. Who
 * appears is what a shot's staging places, so the script lists no subjects. The structure neither grades the screenplay's prose nor builds one
 * shot per beat by itself.
 */
export interface IAutoMovieScript {
  /**
   * One-sentence summary of the film; non-blank. The plain-text screenplay
   * prints the intent root's logline instead when a tree is present.
   */
  logline: string;

  /** Non-blank intent or mood the shots should serve. */
  theme: string;

  /**
   * The ordered beats, at least one, with distinct ids; each becomes a shot.
   *
   * @minItems 1
   */
  beats: IAutoMovieBeat[];

  /**
   * The screenplay refinement tree from one intent down to beat nodes carrying
   * stage direction, dialogue and shot captions, or absent or `null` when the
   * flat {@link beats} are the whole authored structure. When present, its beat
   * nodes join `beats` one to one.
   */
  tree?: IAutoMovieScriptNode[] | null;
}
