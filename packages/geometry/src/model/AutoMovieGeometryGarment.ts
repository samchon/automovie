import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentControl,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coarsenGarment } from "../internal/garment-cut/coarsenGarment";
import { finishGarment } from "../internal/garment-finish/finishGarment";
import { installCut } from "../internal/garment-cut/installCut";
import { readGarmentSite } from "../internal/garment-cut/readGarmentSite";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** Register the cut once per database and return its request-scoped call. */
  export function install(registry: IAutoMovieCompilerRegistry): ReturnType<typeof installCut> {
    return installCut(registry);
  }

  /**
   * Sew a cut garment again with fewer particles, for a solve that shows the
   * unchanged garment. Refuse a spacing that is no coarser or loses an opening.
   */
  export function coarsen(
    cut: IAutoMovieGarmentCut,
    spacing: number,
  ): IAutoMovieResult<IAutoMovieGarmentControl, IAutoMovieGeometryError, null> {
    return coarsenGarment(cut, spacing);
  }

  /**
   * Prepare a sewn cloth for a picture. Its faces are divided `levels` times along the curve
   * of the cloth, and its free edges are as thick as their finish states. Contacts, strains
   * and coverage stay those of the solved cloth.
   *
   * @param thickness Metres of one cloth.
   * @param tolerance Metres by which the flat faces of an edge may miss its round.
   * @returns The faces and flat coordinates in metres, and a function that takes the solved
   *   particles, three coordinates each, and returns the positions of the vertices.
   */
  export function prepareFinish(
    topology: IAutoMovieGarmentTopology,
    { thickness, levels, tolerance }: { thickness: number; levels: number; tolerance: number },
  ): ReturnType<typeof finishGarment> {
    return finishGarment(topology, thickness, levels, tolerance);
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
