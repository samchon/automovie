import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IRoute {
  readonly start: number;
  readonly end: number;
  readonly rowing?: { readonly offsets: readonly number[]; readonly catches: readonly number[]; readonly drives: readonly number[] };
  readonly legs: readonly IRoute.ILeg[];
}

export namespace IRoute {
  export interface ILeg {
    readonly start: number;
    readonly end: number;
    readonly length: number;
    readonly origin: IAutoMovieVector3;
    readonly yaw: number;
    readonly reverse: boolean;
    readonly curvature: number;
    readonly grade: number;
    readonly profile: IProfile | ICubic;
  }
  export interface IProfile {
    readonly type: "profile";
    readonly initial: number;
    readonly final: number;
    readonly peak: number;
    readonly ramp: number;
    readonly brake: number;
  }
  export interface ICubic {
    readonly type: "cubic";
    readonly linear: IAutoMovieVector3;
    readonly quadratic: IAutoMovieVector3;
    readonly cubic: IAutoMovieVector3;
    readonly target: IAutoMovieVector3;
    readonly knots: readonly number[];
    readonly distances: readonly number[];
  }
  export interface ISample {
    readonly frame: IAutoMovieRigidTransform;
    readonly index: number;
    readonly distance: number;
    readonly yaw: number;
    readonly speed: number;
    readonly acceleration: number;
    readonly yawRate: number;
  }
}
