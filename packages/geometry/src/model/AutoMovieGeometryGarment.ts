import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentControl,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coarsenGarment } from "../internal/garment-cut/coarsenGarment";
import { collectSectionNames } from "../internal/garment-cut/collectSectionNames";
import { heldGarmentParticles } from "../internal/garment-cut/heldGarmentParticles";
import { installCut } from "../internal/garment-cut/installCut";
import { measureGarmentThickness } from "../internal/garment-cut/measureGarmentThickness";
import { nameGarmentPart } from "../internal/garment-cut/nameGarmentPart";
import { placeGarmentSolids } from "../internal/garment-cut/placeGarmentSolids";
import { readGarmentSite } from "../internal/garment-cut/readGarmentSite";
import { resolveGarmentSite } from "../internal/garment-cut/resolveGarmentSite";
import { rimWeights as computeRimWeights } from "../internal/garment-cut/rimWeights";
import { finishGarments } from "../internal/garment-finish/finishGarments";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** The measured sections to request, in order of first use in the figures. */
  export const sectionNames = collectSectionNames;

  /**
   * Measure each draw triangle's full thickness in metres, including its own
   * material and plies. The maximum over an empty cut is the base thickness.
   * For a ply field, stacks gives the mean ply count on each triangle.
   */
  export function measureThickness(
    topology: Pick<IAutoMovieGarmentTopology, "panels" | "indices" | "plies">,
    pattern: IAutoMovieGarmentPattern,
    base: number,
  ): IAutoMovieGarmentSolver.IThickness & { readonly maximum: number; readonly stacks?: Float64Array } {
    return measureGarmentThickness(topology, pattern, base);
  }

  /**
   * Held particles, the hold of each and their flat distance in metres below its opening.
   */
  export function heldParticles(
    cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
    topology: IAutoMovieGarmentTopology,
  ): readonly {
    readonly particle: number;
    readonly below: number;
    readonly hold: IAutoMovieGarmentCut.IHold;
  }[] {
    return heldGarmentParticles(cut, topology);
  }

  /**
   * Register the cut once per database and return its request-scoped call.
   */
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
   *   positions, one for all copies of a sewn point. Each surface can replace the cut's
   *   topology in `placeSolids`. Its sites follow the divided faces and rims. Its point
   *   numbers start with the solved particles and add only drawing points after them.
   */
  export function prepareFinish(
    layers: readonly { readonly topology: IAutoMovieGarmentTopology; readonly thickness: number }[],
    { levels, tolerance }: { levels: number; tolerance: number },
  ): ReturnType<typeof finishGarments> {
    return finishGarments(layers, levels, tolerance);
  }

  /**
   * Pick the active place of a site for the closures that are shut. Where a face site
   * lists stops along closures, the last shut one takes the place of its base place.
   */
  export function resolveSite(
    site: IAutoMovieGarmentTopology.ISite,
    fastened?: readonly string[],
  ): IAutoMovieGarmentTopology.ISite {
    return resolveGarmentSite(site, fastened);
  }

  /**
   * Read a named site's frame from the cloth's particles, in their space, with
   * the axes that `IAutoMovieGarmentSite` states. Only the site's own particles
   * are read. Returns `null` while its face or mouth is folded to nothing.
   *
   * @param fastened Ids of closures that are shut, moving any site that lists stops for them.
   */
  export function readSite(
    site: IAutoMovieGarmentTopology.ISite,
    at: (particle: number) => IAutoMovieVector3,
    fastened?: readonly string[],
  ): IAutoMovieRigidTransform | null {
    return readGarmentSite(site, at, fastened);
  }

  /**
   * Compute normalized chord-length barycentric weights around a closed 3D polygonal rim,
   * assigning each vertex half of its two incident chord lengths divided by total perimeter.
   */
  export function rimWeights(
    points: readonly IAutoMovieVector3[],
  ): readonly number[] {
    return computeRimWeights(points);
  }

  /**
   * Name the part of a dressing's model that draws a layer, or one form of a solid on it.
   *
   * @param solid Id of the solid. Absent: the cloth of the layer.
   * @param form Which of the solid's forms, by its place in the cut.
   */
  export function namePart(
    layer: string,
    solid?: string,
    form?: number,
  ): string {
    return nameGarmentPart(layer, solid, form);
  }

  /**
   * Put the solids of a cut garment on its cloth, as parts of a model with their materials. A
   * solid whose site is folded to nothing is left out. `carriers` is, for each part, the point of
   * the cloth that carries it.
   *
   * @param positions Where each draw vertex of the cloth lies, as `XYZ` triples.
   * @param fastened Ids of closures that are shut, moving any solid whose site lists stops for them.
   */
  export function placeSolids(
    layer: string,
    cut: Pick<IAutoMovieGarmentCut, "solids"> & {
      readonly topology: Pick<IAutoMovieGarmentTopology, "particles" | "sites"> | null;
    },
    positions: ArrayLike<number>,
    fastened?: readonly string[],
  ): ReturnType<typeof placeGarmentSolids> {
    return placeGarmentSolids(layer, cut, positions, fastened);
  }
}
