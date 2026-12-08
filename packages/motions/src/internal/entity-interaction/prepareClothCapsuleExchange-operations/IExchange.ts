import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IExchangeFrame } from "./IExchangeFrame";

/** Film keys and their synchronized placements. */
export interface IExchange {
  readonly times: readonly number[];
  readonly frames: readonly IExchangeFrame[];
  readonly rootAt: (key: number, t: number) => IAutoMovieRigidTransform;
}
