import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IViolationAppendSurfaceItemsSink } from "../validation-diagnostics/IViolationAppendSurfaceItemsSink";

/**
 * Inputs to `validateMaterialProcedural`, admitting one material's procedural
 * surface within its model.
 */
export interface IValidateMaterialProceduralProps {
  /** The material whose `procedural` surface is admitted. */
  material: IAutoMovieMaterial;

  /** Diagnostic path of the material. */
  path: string;

  /** The model's parts, searched for parts that cite the material. */
  parts: readonly IAutoMovieModelPart[];

  /** Diagnostic path of the parts list. */
  partsPath: string;

  /** Optional pre-indexed parts grouped by material id for O(1) lookup in model validation. */
  partsByMaterial?: ReadonlyMap<
    string,
    readonly { readonly part: IAutoMovieModelPart; readonly index: number }[]
  >;

  /** Collector receiving findings. */
  collector: IViolationAppendSurfaceItemsSink;
}
