import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILooseLeg } from "./ILooseLeg";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { IStepsBegin } from "./IStepsBegin";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";

/**
 * The movements that a staging would have without some of its statements, at one set of seconds.
 *
 * Other seconds need others, so nothing here is taken over to them.
 */
export interface IWorlds {
  /** The services of the declared movement, from which each of the others gets names of its own. */
  readonly passes: IPasses;

  /** Numbers of the statements that are silent in the movement that asks. The declared one has none. */
  readonly silent: ReadonlySet<number>;

  /** What was played so far, by the names of `worldName`, also where nothing came out. */
  readonly played: Map<string, IAutoMovieStagingResult<IWorld>>;

  /** From where the movement that asks goes on. Absent, it is played from the begin of the staging. */
  readonly begin?: IStepsBegin;

  /**
   * Plays a staging at the seconds that it has, whatever its movement asks for. What is handed
   * over with it is for the frames that it reads from others of these movements.
   */
  readonly play: (timed: ITimed, worlds: IWorlds) => IAutoMovieStagingResult<Pick<IPlayed, "movement" | "tracks"> & { readonly loose: readonly ILooseLeg[] }>;
}
