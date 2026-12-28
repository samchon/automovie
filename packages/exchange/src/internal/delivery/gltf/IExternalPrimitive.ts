import type { IAutoMovieMesh, IAutoMovieMeshGeometry } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";

/** A triangle primitive of an imported file, whichever nodes and models show it. */
export interface IExternalPrimitive {
  /**
   * Its surface in the axes of its node, without the skin, or null where it cannot be
   * drawn. Uses that place it by a transform share this one object, so that the exporter
   * writes its streams once.
   */
  readonly geometry: IExternalPrimitive.IGeometry | null;

  /** Attributes as the file declares them, for what depends on the node. */
  readonly attributes: Record<string, unknown>;

  /** ID of its material in the asset, or null for the default surface. */
  readonly material: string | null;

  /** What the primitive breaks of the format, told once for each model that shows it. */
  readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
}
export namespace IExternalPrimitive {
  /** A mesh geometry whose vertex data are packed. */
  export interface IGeometry extends IAutoMovieMeshGeometry {
    mesh: IMesh;
  }

  /** Vertex data as an accessor holds them. */
  export interface IMesh extends IAutoMovieMesh {
    positions: Float32Array;
    normals: Float32Array | null;
    indices: Uint32Array | null;
  }
}
