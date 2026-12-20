import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IReleaseSwing {
  readonly track: IGoalTrack;
  readonly prop: string;
  readonly centre: Vector;
  readonly delivery: number;
  readonly time: number;
  readonly velocity: Vector;
  position(second: number): Vector;
}
