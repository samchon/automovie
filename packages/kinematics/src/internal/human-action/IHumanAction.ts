import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { ITravelClock } from "../human-travel/ITravelClock";

export interface IHumanAction {
  readonly travel?: ITravelClock;
  readonly travelOffset?: number;
  readonly row: Reader.IAction;
  readonly parts: readonly IHumanAction.Part[];
}

export namespace IHumanAction {
  export type Part = Context.IData<IAutoMovieMotionHumanOperand | Exclude<IAutoMovieMotionHumanPart, { type: "input" }>>;
}
