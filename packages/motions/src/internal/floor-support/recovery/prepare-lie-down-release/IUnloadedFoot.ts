import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

export interface IUnloadedFoot {
  readonly goal: IAutoMovieHumanLimbGoal;
  readonly toes: readonly [number, number, number];
}
