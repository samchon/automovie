import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { installModel } from "../internal/model-runtime/installModel";
import { modelMovementRig } from "../internal/model-runtime/modelMovementRig";
import { modelReshape } from "../internal/model-runtime/modelReshape";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Assemble a kinematic rig when a model publishes only joints and carrying sites. */
  export const movementRig = modelMovementRig;

  /** Pass one thing through its declared shapes, vertices and sites together. */
  export const reshape = modelReshape;

  /**
   * Register the reads of models in one session.
   *
   * @param providers Who calculates the products of declarations that this package does not
   *   know. Absent, only models and garments are read.
   */
  export function install(
    registry: IAutoMovieCompilerRegistry, providers: readonly IAutoMovieCompilerModelProvider[] = [],
  ): ReturnType<typeof installModel> {
    return installModel(registry, providers);
  }
}
