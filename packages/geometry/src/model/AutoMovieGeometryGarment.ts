import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentTopology,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { installCut } from "../internal/garment-cut/installCut";
import { readGarmentSite } from "../internal/garment-cut/readGarmentSite";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** Register the cut once per database and return its request-scoped call. */
  export function install(registry: IAutoMovieCompilerRegistry): ReturnType<typeof installCut> {
    return installCut(registry);
  }

  /**
   * Read a named site's frame from the cloth's particles, in their space, with
   * the axes that `IAutoMovieGarmentSite` states. Only the site's own particles
   * are read. Returns `null` while its face or mouth is folded to nothing.
   */
  export function readSite(
    site: IAutoMovieGarmentTopology.ISite,
    at: (particle: number) => IAutoMovieVector3,
  ): IAutoMovieRigidTransform | null {
    return readGarmentSite(site, at);
  }
}
