import type {
  IAutoMovieHumanApertureEdge,
  IAutoMovieHumanConstructionPath,
  IAutoMovieHumanLoftMesh,
} from "@automovie/interface";

import { humanApertureConstructionGenerate } from "../../../internal/root-attachment/aperture-construction/humanApertureConstructionGenerate";

/**
 * Construction paths read from the actual aperture columns, without another
 * fit.
 */
export namespace AutoMovieHumanApertureConstruction {
  /**
   * Preserve cut order for transverse rings and sample up to 24 longitudinal
   * profiles for legibility. Selection changes only the drawing density; every
   * drawn point is an existing skin vertex in the same generation.
   *
   * @param mesh Generated skin in registered millimetres.
   * @param name Calibrated aperture identity.
   * @param edges Directed retained-skin boundary circuit.
   * @param columns Mesh vertex addresses from exterior to interior.
   * @returns Shared skin samples for the construction pass.
   */
  export function generate(
    mesh: IAutoMovieHumanLoftMesh.IContext,
    name: string,
    edges: readonly IAutoMovieHumanApertureEdge[],
    columns: ReadonlyMap<number, readonly number[]>,
  ): IAutoMovieHumanConstructionPath[] {
    return humanApertureConstructionGenerate(mesh, name, edges, columns);
  }
}
