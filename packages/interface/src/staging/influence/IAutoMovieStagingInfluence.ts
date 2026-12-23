import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingWindow } from "../term/IAutoMovieStagingWindow";
import type { IAutoMovieStagingInfluenceLaw } from "./IAutoMovieStagingInfluenceLaw";

/** Something from outside that acts on bodies. */
export interface IAutoMovieStagingInfluence extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "influence";

  /** When it acts. An impulse needs a moment, everything else an interval. */
  readonly when: IAutoMovieStagingWindow;

  /** What acts. */
  readonly law: IAutoMovieStagingInfluenceLaw;
}
