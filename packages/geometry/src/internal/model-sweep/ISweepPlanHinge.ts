import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ISweepPlanHinge {
  readonly type: "hinge";
  readonly pivot: IAutoMovieVector3;
  readonly degrees: number;
}
