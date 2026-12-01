import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanLegKey } from "./IHumanLegKey";

/*
 * A leg's keys.
 */
export interface IHumanLegKeys {
  /* The leg. */
  side: AutoMovieHumanSide;

  /* The live input whose frame the keys are in; the world when absent. */
  input?: string;

  /* The ankle's keys, in time order. */
  keys: readonly IHumanLegKey[];

  /* The second the track starts to write. */
  from: number;

  /* The second it stops. */
  to: number;

  /*
   * The second, after `from`, the knee is back in its own plane; it keeps the
   * entry's throughout when absent.
   */
  settled?: number;
}
