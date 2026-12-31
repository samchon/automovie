import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurfaceNet } from "./IHumanSurfaceNet";

/**
 * Closed skin of one person.
 *
 * Positions are metres in the skin's frame: X forward, Y up, Z right.
 */
export interface IHumanSurface {
  readonly positions: Float64Array;
  readonly normals: Float64Array;
  readonly indices: Uint32Array;
  /** Part names. A reflected part ends in `.right`. */
  readonly parts: readonly string[];
  /** Part that shapes each vertex most, as an index into `parts`. */
  readonly owners: Int32Array;
  /** Sketch number along that part and share around it, per vertex. */
  readonly charts: Float64Array;
  /** What the skin was asked for and does not show. */
  readonly notes: readonly IAutoMovieConstructionDiagnostic[];
  /** Opposing lip rolls already meet at matching stations. Only the slit needs sealing. */
  readonly pairedLipMargins?: true;
  /** Physical rows in anatomical traversal order before any chart split. */
  readonly boundaries?: Readonly<Record<string, Int32Array>>;
  /** Rows with distinct endpoints. Other rows also contain the last-to-first edge. */
  readonly openBoundaries?: ReadonlySet<string>;
  /** Opposing physical margins and directed intervals before chart duplication. */
  readonly net?: IHumanSurfaceNet;
  /** A second chart witnessed on a registered rail, before opening ownership settles. */
  readonly cutCharts?: ReadonlyMap<number, readonly [owner: number, station: number, share: number]>;
  /** Sagittal mirror partner index per vertex when constructed with exact symmetry. */
  readonly partners?: Int32Array;
  /** Face bounds and sampled gaps in the original loft, in sketch millimetres before trimming and sealing. */
  readonly loftFaces?: AutoMovieGeometryLoftAssembly.IMesh["faces"];
  /** General clear-run bypass and restart accounting from the loft contour pass. */
  readonly contour?: AutoMovieGeometryLoftAssembly.IMesh["contour"];
}
