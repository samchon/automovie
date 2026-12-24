import { measureTuplePlanarArea as internalMeasureTuplePlanarArea } from "../internal/planar-area/measureTuplePlanarArea";
import { clipPlanarPolygonEdge as internalClipPlanarPolygonEdge } from "../internal/planar-region/clipPlanarPolygonEdge";
import { combinePlanarRegions as internalCombinePlanarRegions } from "../internal/planar-region/combinePlanarRegions";
import { subtractPlanarRegions as internalSubtractPlanarRegions } from "../internal/planar-region/subtractPlanarRegions";
import { triangulateRegion as triangulate } from "../internal/planar-region/triangulateRegion";

/** Shared planar area operations. */
export namespace AutoMovieGeometryPlanarAreaOperations {
  export const measureTuplePlanarArea = internalMeasureTuplePlanarArea;
  export const triangulateRegion = triangulate;
  export const clipPlanarPolygonEdge = internalClipPlanarPolygonEdge;

  /**
   * Join, intersect or subtract two groups of planar regions. A group may hold
   * regions that touch, overlap or lie inside each other. Returns separate
   * regions with holes for a triangulation or an extrusion, none when nothing is
   * left, or a finding when the result hangs together in one corner only.
   */
  export const combinePlanarRegions = internalCombinePlanarRegions;

  /**
   * Cut openings of any outline out of one region. They may cross its edge, touch
   * and overlap. Returns the parts that stand, with a warning for each two
   * openings that share an area, since that is often a slip of the author.
   */
  export const subtractPlanarRegions = internalSubtractPlanarRegions;
}
