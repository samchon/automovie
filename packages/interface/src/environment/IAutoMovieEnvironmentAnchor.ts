import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** World frame resolved once per placement. SDFormat FrameSemantics.cc:1745–1783. */
export interface IAutoMovieEnvironmentAnchor {
  /** Literal entry and anchor segments, independent of the model's content key. */
  readonly path: readonly [entry: string, ...anchors: string[]];

  /** Anchor to world at rest, with translation in metres. */
  readonly frame: IAutoMovieRigidTransform;
}
