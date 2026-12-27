import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMoviePartPoseRequest,
} from "@automovie/interface";

import { installModel } from "../internal/model-runtime/installModel";
import { modelReshape } from "../internal/model-runtime/modelReshape";
import { restExtent as restExtentInternal } from "../internal/model-runtime/restExtent";
import { assemblePartModel } from "../internal/part-model/assemblePartModel";
import { preparePartReader } from "../internal/part-model/preparePartReader";
import { realizePartAppearance as realizePartAppearanceInternal } from "../internal/part-model/realizePartAppearance";
import type { IAutoMovieGeometryPartAppearanceOptions } from "./IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "./IAutoMovieGeometryPartInput";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Pass one thing through its declared shapes, vertices and sites together. */
  export const reshape = modelReshape;

  /**
   * Compile a reusable part-model tree into immutable physical, kinematic and
   * provenance tables independently of authoring order.
   */
  export function assemblePart(
    input: IAutoMovieGeometryPartInput,
  ): ReturnType<typeof assemblePartModel> {
    return assemblePartModel(input);
  }

  /**
   * Prepare an immutable pose, solid and drive-inertia reader over one compiled
   * part-model record.
   */
  export function preparePart(
    compiled: IAutoMovieGeometryPartCompiled,
    request: IAutoMoviePartPoseRequest,
  ): ReturnType<typeof preparePartReader> {
    return preparePartReader(compiled, request);
  }

  /**
   * Realize the display model of a compiled part-model honoring per-occurrence
   * detail intent and optional planar G0/G1 visual seams without altering physical
   * layout, mass, sites or collision solids.
   */
  export function realizePartAppearance(
    compiled: IAutoMovieGeometryPartCompiled,
    options?: IAutoMovieGeometryPartAppearanceOptions,
  ): ReturnType<typeof realizePartAppearanceInternal> {
    return realizePartAppearanceInternal(compiled, options);
  }

  /**
   * Measure the axis-aligned rest bounding box of a model's parts in model coordinates.
   */
  export function restExtent(
    parts: readonly Pick<IAutoMovieModelPart, "geometry" | "transform">[],
  ): IAutoMovieModelProducts.IExtent {
    return restExtentInternal(parts);
  }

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
