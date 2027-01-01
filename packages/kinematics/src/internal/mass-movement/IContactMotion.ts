import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementSource } from "./IMovementSource";

/** A fitted displacement retains the frame law that generated its knots. */
export interface IContactMotion extends IAutoMovieResolvedPieces {
  readonly transport?: IContactMotion.ITransport;
}

export namespace IContactMotion {
  /** The inputs survive copying without the prepared phase reader. */
  export interface ITransport extends Pick<IMovementSource, "staging" | "schedule" | "pieces" | "phase" | "tolerance"> {
    readonly frame: IAutoMovieResolvedFrame;
    readonly from: IAutoMovieRigidTransform;
    readonly turns: boolean;
    readonly prepared?: Read;
  }

  /** Displacement, translational velocity and world angular velocity in radians per second. */
  export interface ISample {
    readonly at: IAutoMovieRigidTransform;
    readonly linear: IAutoMovieVector3;
    readonly angular: IAutoMovieVector3;
  }

  /** Only the internal fixed-frame reader can omit the velocity calculation. */
  export const displacement = Symbol();
  export type ReadPose = (second: number, side: AutoMovieCompilerSide) => IAutoMovieRigidTransform | null;
  export interface Read {
    (second: number, side: AutoMovieCompilerSide): ISample | null;
    readonly [displacement]?: ReadPose;
  }
}
