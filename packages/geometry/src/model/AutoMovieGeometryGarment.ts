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
import { installCut } from "../internal/garment-cut/installCut";
import { readGarmentSite } from "../internal/garment-cut/readGarmentSite";
import { finishGarments } from "../internal/garment-finish/finishGarments";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** Register the cut once per database and return its request-scoped call. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): ReturnType<typeof installCut> {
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
   * Prepare the cloths of one wearer for a picture. Their faces are divided `levels` times
   * along the curve of the cloth, and their free edges are as thick as their finish states.
   * Cloths worn over each other must be prepared together, or their curves may cross.
   * Contacts, strains and coverage stay those of the solved cloth.
   *
   * @param layers The cloths, each with the metres of its thickness.
   * @param tolerance Metres by which the flat faces of an edge may miss its round, and by
   *   which two cloths may miss their distance.
   * @returns The faces and flat coordinates in metres of each surface, and a function that
   *   takes the solved particles of each cloth, three coordinates each, and returns the
   *   positions of the vertices of each surface. `shade` returns the unit normals at those
   *   positions, one for all copies of a sewn point.
   */
  export function prepareFinish(
    layers: readonly { readonly topology: IAutoMovieGarmentTopology; readonly thickness: number }[],
    { levels, tolerance }: { levels: number; tolerance: number },
  ): ReturnType<typeof finishGarments> {
    return finishGarments(layers, levels, tolerance);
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
