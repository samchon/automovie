import type { IAutoMovieVector3 } from "@automovie/interface";

export type ISweepPlanMotion = ISweepPlanMotion.IHinge | ISweepPlanMotion.ISlide;

export namespace ISweepPlanMotion {
  export interface IHinge {
    readonly type: "hinge";
    readonly pivot: IAutoMovieVector3;
    readonly degrees: number;
  }

  export interface ISlide {
    readonly type: "slide";
    readonly direction: IAutoMovieVector3;
    readonly metres: number;
  }
}
