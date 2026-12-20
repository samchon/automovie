import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieShot } from "./IAutoMovieShot";
import type { IAutoMovieTransition } from "./IAutoMovieTransition";
import type { IAutoMovieTrim } from "./IAutoMovieTrim";

/** One use of a shot. OpenTimelineIO 363d71e8a986 item.cpp:60–84. */
export interface IAutoMovieSequenceShot extends IAutoMovieCompilerNode {
  readonly type: "play";
  readonly shot: IAutoMovieCompilerUse<IAutoMovieShot>;
  /** Central shot-local span excluding transition handles, null for the entire source. */
  readonly trim: IAutoMovieTrim | null;

  /**
   * Film seconds per production second. Olive 7e0e94abf661 clip.cpp:155–224.
   *
   * @exclusiveMinimum 0
   */
  readonly playbackRate: number;
  /** Outgoing blend with the next shot, null for a cut or the track end. */
  readonly transition: IAutoMovieTransition | null;
}
