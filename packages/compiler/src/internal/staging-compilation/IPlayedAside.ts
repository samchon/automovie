import type { ILook } from "./ILook";
import type { ILooseLeg } from "./ILooseLeg";
import type { IPlayed } from "./IPlayed";
import type { ITimed } from "./ITimed";

/** What is read of a movement that is played beside the declared one. */
export interface IPlayedAside extends Pick<IPlayed, "movement" | "tracks"> {
  /** The staging at its seconds, before any contact has got its place. */
  readonly timed: ITimed;

  /** Every request of loose things with its runs. */
  readonly loose: readonly ILooseLeg[];

  /** Numbers of the steps that need no more work. */
  readonly done: ReadonlySet<number>;

  /** The distances that the last look has heard. */
  readonly distances: Pick<ILook["distances"], "measured">;
}
