import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IAerialClock } from "../human-aerial/IAerialClock";
import type { IClimbClock } from "../human-step-climb/IClimbClock";
import type { IStepClock } from "../human-step-over/IStepClock";
import type { ITravelClock } from "../human-travel/ITravelClock";

export interface IHumanAction {
  readonly barEntry?: IAutoMovieRigidTransform;
  readonly cues?: IAutoMovieMotionHumanPrepared["cues"];
  readonly climb?: IClimbClock;
  readonly step?: IStepClock;
  readonly aerial?: IAerialClock;
  readonly travel?: ITravelClock;
  readonly travelOffset?: number;
  readonly row: Reader.IAction;
  readonly parts: readonly IHumanAction.Part[];
}

export namespace IHumanAction {
  export type Part = Context.IData<IAutoMovieMotionHumanOperand | Exclude<IAutoMovieMotionHumanPart, { type: "input" }>>;
}
