import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** World frame resolved once per placement. SDFormat FrameSemantics.cc:1745–1783. */
export interface IAutoMovieEnvironmentAnchor {
  /** Environment-relative path, unique across entry, socket and model frames. */
  readonly id: string;

  /** Owning occurrence, independent of the model's content key. */
  readonly entryId: string;

  /** Anchor to world at rest, with translation in metres. */
  readonly frame: IAutoMovieRigidTransform;
}
