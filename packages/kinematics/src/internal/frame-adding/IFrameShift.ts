import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";

/** What one addition gives a frame at one second. */
export interface IFrameShift {
  /** The frame whose axes state the direction. */
  readonly axes: IMoving;

  /** Metres along these axes. */
  readonly move: IFrameShift.IChanging;

  /** A turn about these axes as a rotation vector, degrees. */
  readonly turn: IFrameShift.IChanging;
}
export namespace IFrameShift {
  /** A vector with its change per second. */
  export interface IChanging {
    readonly value: IAutoMovieVector3;
    readonly rate: IAutoMovieVector3;
  }
}
