import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IViolationAppendRangeItemsSink } from "../validation-diagnostics/IViolationAppendRangeItemsSink";

/**
 * Inputs to `validateMaterialLobes`, admitting the optional anisotropy, fibre,
 * sheen and specular-intensity lobes of one material.
 */
export interface IValidateMaterialLobesProps {
  /** The material whose lobes are admitted. */
  material: IAutoMovieMaterial;

  /** Diagnostic path of the material. */
  path: string;

  /** The model's parts, searched for meshes that cite the material. */
  parts: readonly IAutoMovieModelPart[];

  /** Diagnostic path of the parts list. */
  partsPath: string;

  /** Optional pre-indexed parts grouped by material id for O(1) lookup in model validation. */
  partsByMaterial?: ReadonlyMap<
    string,
    readonly { readonly part: IAutoMovieModelPart; readonly index: number }[]
  >;

  /** Collector receiving findings. */
  collector: IViolationAppendRangeItemsSink;
}
