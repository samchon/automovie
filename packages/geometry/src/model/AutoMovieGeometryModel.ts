import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { modelMovementRig } from "../internal/model-runtime/modelMovementRig";
import { modelReshape } from "../internal/model-runtime/modelReshape";
import { installModel } from "../internal/model-runtime/installModel";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Assemble a kinematic rig when a model publishes only joints and carrying sites. */
  export const movementRig = modelMovementRig;

  /** Pass one thing through its declared shapes, vertices and sites together. */
  export const reshape = modelReshape;

  /** Share the installed Human service without importing its implementation. */
  export function install(
    registry: IAutoMovieCompilerRegistry, human: Parameters<typeof installModel>[1],
  ): ReturnType<typeof installModel> {
    return installModel(registry, human);
  }
}
