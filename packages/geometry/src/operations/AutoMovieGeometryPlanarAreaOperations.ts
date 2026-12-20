import { clipPlanarPolygonEdge as internalClipPlanarPolygonEdge } from "../internal/planar-region/clipPlanarPolygonEdge";
import { measureTuplePlanarArea as internalMeasureTuplePlanarArea } from "../internal/planar-area/measureTuplePlanarArea";
import { triangulateRegion as triangulate } from "../internal/planar-region/triangulateRegion";

/** Shared planar area operations. */
export namespace AutoMovieGeometryPlanarAreaOperations {
  export const measureTuplePlanarArea = internalMeasureTuplePlanarArea;
  export const triangulateRegion = triangulate;
  export const clipPlanarPolygonEdge = internalClipPlanarPolygonEdge;
}
