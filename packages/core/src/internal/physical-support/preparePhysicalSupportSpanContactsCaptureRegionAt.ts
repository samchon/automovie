import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import { PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS } from "../physical-push-recovery/PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS";
import { preparePhysicalCaptureRegionRawAt } from "../physical-push-recovery/preparePhysicalCaptureRegionRawAt";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";

export function preparePhysicalSupportSpanContactsCaptureRegionAt<State>(
  polygon: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  omega: number,
  reach: readonly AutoMovieCorePhysicalSupportSpanContacts.IReachAt<State>[],
): (
  capture: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  state: State,
) => (remaining: number) => AutoMovieCorePhysicalPlanarPolygon.IPoint[] {
  if (reach.length === 0) return () => () => [];
  const count: number =
    PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS -
    1;
  const discs = reach.map(({ center, radius }) => {
    const offsets = Array.from({ length: count }, (_, i) => ({
      x: radius * Math.cos((2 * Math.PI * i) / count),
      y: radius * Math.sin((2 * Math.PI * i) / count),
    }));
    function place(at: AutoMovieCorePhysicalPlanarPolygon.IPoint) {
      const vertices = planarPolygonHull(
        offsets.map((p) => ({ x: at.x + p.x, y: at.y + p.y })),
      );
      return {
        vertices,
        clip: preparePlanarPolygonIntersect(vertices),
      };
    }
    if (typeof center === "function")
      return (state: State) => place(center(state));
    const fixed = place(center);
    return (): typeof fixed => fixed;
  });
  const at = preparePhysicalCaptureRegionRawAt(
    Math.max(...reach.map(({ radius }) => radius)),
  )(polygon);
  return (capture, state) => {
    const read = at({ capture, omega });
    const placed = discs.map((disc) => disc(state));
    const first = placed[0]!.vertices;
    const clip = placed.map((disc) => disc.clip);
    const others = clip.slice(1);
    return (remaining) => {
      const raw = read(remaining);
      let region = raw ?? first;
      for (const intersect of raw === undefined ? others : clip) {
        if (region.length === 0) return [];
        region = intersect(region);
      }
      return region;
    };
  };
}
