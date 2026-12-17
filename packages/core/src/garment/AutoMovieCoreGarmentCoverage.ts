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

  /** An attached single-panel draw buffer with no independent sewn particles. */
  export interface IAttached extends Omit<IRequest, "topology" | "panels"> {
    readonly indices: readonly number[];
    /** Signed per-vertex inset on the skin. Measure the positive part of each listed face. */
    readonly inside: ArrayLike<number>;
  }

  /** Certify an attached panel up to the linearly interpolated patch boundary. */
  export function measureAttached(
    request: IAttached,
  ): IAutoMovieResult<IReport, IAutoMovieGeometryError, null> {
    return measureGarmentCoverage(request);
  }

  /** The required panels of one layer and its allowed outward distance. */
  export type ILayer = Pick<IRequest, "topology" | "positions" | "minimum" | "maximum"> & {
    readonly panels: readonly string[];
  };

  export interface IStack extends Pick<
    IRequest,
    "wearer" | "faces" | "budget" | "refinements"
  > {
    /** Ordered from skin to exterior. Their standoff ranges may overlap. */
    readonly layers: readonly ILayer[];
  }

  /** Areas in square metres. Overlapping panels count once. */
  export interface IReport {
    readonly required: number;
    readonly uncovered: number;
    readonly unresolved: number;
    /** First required face with an opening or incomplete calculation. */
    readonly first: number | null;
    /** Missing or unresolved m² by skin triangle. Width is the largest minimum altitude of a missing fan triangle, in metres. */
    readonly gaps: readonly { face: number; uncovered: number; unresolved: number; width: number }[];
  }

  /**
   * Measure the union of front-facing projections within the standoff.
   * Wind skin and all sewn panels outward. A reversed panel contributes
   * no coverage. Exhausting both budgets leaves the affected area unresolved.
   */
  export function measure(
    request: IRequest,
  ): IAutoMovieResult<IReport, IAutoMovieGeometryError, null> {
    return measureGarmentCoverage(request);
  }

  /**
   * Require the designated panels to cover the patch in order. Every
   * intersection along a shared outward ray, including folds and other
   * panels, must follow the supplied order. Check physical contact
   * and swept intervals separately with AutoMovieCoreGarmentContact.
   */
  export function qualify(
    request: IStack,
  ): IAutoMovieResult<readonly IReport[], IAutoMovieGeometryError, null> {
    const { layers, ...patch } = request;
    if (!layers.length)
      return refuseGeometry("measurement", "Supply at least one layer.", { path: "layers" });
    const reports: IReport[] = [];
    let prior: Map<number, number[][][]> | undefined;
    for (const [i, layer] of layers.entries()) {
      if (!layer.panels?.length)
        return refuseGeometry("measurement", "Name the intended panels in each layer.",
          { path: "layers", value: i });
      const current = new Map<number, number[][][]>();
      const result = measureGarmentCoverage(
        { ...patch, ...layer },
        layers.length > 1 ? { prior, current } : undefined,
      );
      if (!result.success) return result;
      prior = current;
      if (result.value.first !== null)
        return refuseGeometry("measurement", "Required coverage is incomplete.",
          { path: "layers[" + i + "]", value: result.value });
      reports.push(result.value);
    }
    return { success: true, value: reports };
  }
}
