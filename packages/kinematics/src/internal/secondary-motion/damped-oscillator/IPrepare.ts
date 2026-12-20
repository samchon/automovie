import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IState as IDampedOscillatorState } from "./IState";

export type IPrepare = (
  state: IDampedOscillatorState,
  alpha: IAutoMovieVector3,
  beta: IAutoMovieVector3,
) => (t: number) => IDampedOscillatorState;
