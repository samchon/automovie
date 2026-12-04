import type {
  IAutoMovieFootPlant,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type { IStageGround } from "../scene-staging/IStageGround";
import type { IScopedGaitGround } from "./IScopedGaitGround";

export interface ICheckScopedGaitContactsProps {
  scope: IStageGround;
  period: number;
  duration: number;
  plants: readonly IAutoMovieFootPlant[];
  groundEvidence: readonly IScopedGaitGround[];
  out: IAutoMovieViolationAppendSink;
  path: string;
}
