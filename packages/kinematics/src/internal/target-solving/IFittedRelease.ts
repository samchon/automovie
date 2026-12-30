import type { ITimed } from "../leg-solving/ITimed";
import type { IHeldDeparture } from "./IHeldDeparture";

/** Speed goals and held roots that determine the incoming rates. */
export interface IFittedRelease {
  readonly timed: ITimed;
  readonly carriers: ReadonlySet<number> | undefined;
  readonly held: readonly IHeldDeparture[];
}
