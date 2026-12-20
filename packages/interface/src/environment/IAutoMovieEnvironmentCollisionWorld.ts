import type { AutoMovieCompilerKey } from "../compiler";
import type { IAutoMovieEnvironmentCollisionShape } from "./IAutoMovieEnvironmentCollisionShape";

/** Shared read-only scene. Jolt QuadTree.cpp:1137–1188 queries candidates before narrow phase. */
export interface IAutoMovieEnvironmentCollisionWorld {
  /** Content key of the indexed world, including frame and geometry changes. */
  readonly key: AutoMovieCompilerKey;

  /** Fixed model parts, constructed solids, mass blocks and exact terrain. */
  readonly anchored: readonly IAutoMovieEnvironmentCollisionShape[];

  /** Movable shapes at rest. Motion supplies the actual placements by time. */
  readonly movable: readonly IAutoMovieEnvironmentCollisionShape[];
}
