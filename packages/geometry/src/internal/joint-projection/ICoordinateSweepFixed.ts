import type { IAutoMovieRestFrame } from "@automovie/interface";

import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";

/*
 * What every query of one projector shares.
 */
export interface ICoordinateSweepFixed {
  /**
   * The authored joint rest frame, when available.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * The projector's composer on the joint's basis and that frame.
   */
  compose: IJointComposer;

  /**
   * Optional zero-allocation composer writing directly into a flat buffer.
   */
  composeInto?: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void;
}

type IJointComposer = AutoMovieGeometryKinematicsOperations.IJointComposer;
