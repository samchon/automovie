import type {
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureGarmentCoverage } from "../internal/garment-coverage/measureGarmentCoverage";
import { refuseGeometry } from "../internal/geometry-result/refuseGeometry";

/** Coverage of a designated skin patch by a free, sewn garment at one pose. */
export namespace AutoMovieCoreGarmentCoverage {
  export interface IRequest {
    readonly wearer: IAutoMovieGarmentWearer;
    /** Distinct required skin triangle ordinals, after any opening margins. */
    readonly faces: readonly number[];
    readonly topology: IAutoMovieGarmentTopology;
    /** Packed world metres in physical particle order. */
    readonly positions: ArrayLike<number>;
    /** Omit to include every panel. */
    readonly panels?: readonly string[];
    /** Closed standoff interval along each skin face's outward normal, in metres. */
    readonly minimum: number;
    readonly maximum: number;
    /** Maximum convex fragments retained per skin triangle. */
    readonly budget: number;
    /** Maximum midpoint subdivisions per original skin face on overflow. */
    readonly refinements?: number;
  }

  /** The required panels of one layer and its allowed outward distance. */
  export type ILayer = Pick<IRequest, "topology" | "positions" | "minimum" | "maximum"> & {
    readonly panels: readonly string[];
  };

  export interface IStack extends Pick<IRequest, "wearer" | "faces" | "budget" | "refinements"> {
    /** Ordered from skin to exterior with disjoint closed standoff ranges. */
    readonly layers: readonly ILayer[];
  }

  /** Areas in square metres. Overlapping panels count once. */
  export interface IReport {
    readonly required: number;
    readonly uncovered: number;
    readonly unresolved: number;
    /** First required face with an opening or incomplete calculation. */
    readonly first: number | null;
  }

  /**
   * Measure the union of front-facing projections within the standoff.
   * Wind skin and all sewn panels outward. A reversed panel contributes
   * no coverage. Exhausting both budgets leaves the affected area unresolved.
   */
  export function measure(request: IRequest): IAutoMovieResult<IReport, IAutoMovieGeometryError, null> {
    return measureGarmentCoverage(request);
  }

  /**
   * Require the designated panels to cover the patch in order. Every
   * intersection from skin to the outer bound, including folds and other
   * panels, must stay within its layer's own range. Check physical contact
   * and swept intervals separately with AutoMovieCoreGarmentContact.
   */
  export function qualify(request: IStack): IAutoMovieResult<readonly IReport[], IAutoMovieGeometryError, null> {
    const { layers, ...patch } = request;
    if (!layers.length) return refuseGeometry("measurement", "Supply at least one layer.", { path: "layers" });
    const reports: IReport[] = [];
    for (const [i, layer] of layers.entries()) {
      if (!layer.panels?.length || (i && !(layer.minimum > layers[i-1]!.maximum)))
        return refuseGeometry("measurement", "Name the intended panels and separate ordered standoffs.",
          { path: "layers", value: i });
      const result = measureGarmentCoverage({ ...patch, ...layer }, layers.at(-1)!.maximum);
      if (!result.success) return result;
      if (result.value.first !== null)
        return refuseGeometry("measurement", "Required coverage is incomplete.",
          { path: "layers[" + i + "]", value: result.value });
      reports.push(result.value);
    }
    return { success: true, value: reports };
  }
}
