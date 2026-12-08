import { IAutoMovieShotEventContract } from "@automovie/interface";

import type { IReadSoundOccurrence } from "./IReadSoundOccurrence";

/*
 * One audible instant of a shot before it is placed on the film: a sampled
 * contract event or a recorded footfall. Its source mass and contact are
 * derived only once the instant survives the segment's trim.
 */
export interface ISoundOccurrence {
  /*
   * Event-contract id or footfall id, unique within the shot.
   */
  id: string;

  /*
   * Procedural sound family.
   */
  kind: IAutoMovieShotEventContract["kind"];

  /*
   * Shot-local second.
   */
  time: number;

  read: () => IReadSoundOccurrence;
}
