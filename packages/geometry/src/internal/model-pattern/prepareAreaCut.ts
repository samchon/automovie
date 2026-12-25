import type {
  IAutoMoviePlanarRegion,
  IAutoMovieQuaternion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FormFailure } from "../model-form/FormFailure";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "../planar-outline/placeInRing";
import { ringsMeet } from "../planar-outline/ringsMeet";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Cut the copies of one face at an area of the part's plane, given by its separate regions.
 *
 * The area is laid along Z onto the plane of the copy's face, where the two are
 * intersected as planar regions, so the cut runs square to the face of a tilted
 * copy. `corners` are the face's own corners about its place, seen along Z. `at`
 * gives the parts that are left of a copy, none where it lies beside the area and
 * `null` where the copy stays whole.
 */
export function prepareAreaCut(
  face: IAutoMoviePlanarRegion, rotation: IAutoMovieQuaternion, area: readonly IAutoMoviePlanarRegion[],
): {
  corners: IAutoMovieVector2[];
  at: (place: IAutoMovieVector3) => readonly IAutoMoviePlanarRegion[] | null;
} {
  type Ring = readonly IAutoMovieVector2[];
  const u: IAutoMovieVector3 = rotateVector(rotation, { x: 1, y: 0, z: 0 });
  const v: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
  const determinant: number = u.x * v.y - u.y * v.x;
  // Four products of rounded unit components leave this much of a face on edge.
  if (Math.abs(determinant) <= 8 * Number.EPSILON)
    throw new RangeError("An area cannot cut an element that stands on edge to it");
  const own: readonly Ring[] = [face.outer, ...(face.holes ?? [])];
  // A face that crosses itself is told where the element is built.
  const whole: number = partPlanarRegion(face, "face").value.reduce(
    (sum: number, part: IAutoMoviePlanarRegion): number => sum + doubledArea(part),
    0,
  );
  const perimeter: number = own.reduce(
    (total: number, ring: Ring): number =>
      ring.reduce((sum: number, p: IAutoMovieVector2, i: number): number => {
        const q: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
        return sum + hypotBinary64(q.x - p.x, q.y - p.y);
      }, total),
    0,
  );
  return {
    corners: face.outer.map((p: IAutoMovieVector2): IAutoMovieVector2 => ({
      x: u.x * p.x + v.x * p.y, y: u.y * p.x + v.y * p.y,
    })),
    at(place) {
      const laid = (ring: Ring): IAutoMovieVector2[] => ring.map((
        p: IAutoMovieVector2,
      ): IAutoMovieVector2 => {
        const x: number = p.x - place.x;
        const y: number = p.y - place.y;
        return { x: (v.y * x - v.x * y) / determinant, y: (u.x * y - u.y * x) / determinant };
      });
      const regions: IAutoMoviePlanarRegion[] = area.map(({ outer, holes }) => ({
        outer: laid(outer), holes: (holes ?? []).map(laid),
      }));
      const edges: readonly Ring[] = regions.flatMap(({ outer, holes }) => [outer, ...(holes ?? [])]);
      if (!edges.some((edge: Ring): boolean =>
        placeInRing(edge[0]!, face.outer) > 0 || own.some((
          ring: Ring,
        ): boolean => ringsMeet(ring, edge))))
        return regions.some((region) => inPlanarRegion(face.outer[0]!, region)) ? null : [];
      const cut: ReturnType<typeof combinePlanarRegions> =
        combinePlanarRegions([face], regions, "intersection");
      const parts: readonly IAutoMoviePlanarRegion[] | null = cut.value;
      if (parts === null)
        throw new FormFailure("model.pattern", cut.success ? [] : cut.errors);
      const left: number = parts.reduce((
        sum: number,
        part: IAutoMoviePlanarRegion,
      ): number => sum + doubledArea(part), 0);
      // An edge of the copy that only lies along the area's moves by the rounding of
      // both, which takes this much off the copy or leaves this much of it.
      const slack: number = 2 * planarRounding([...face.outer, ...edges.flat()], "x", "y") * perimeter;
      if (left <= slack) return [];
      return whole - left <= slack ? null : parts;
    },
  };

  function doubledArea({ outer, holes }: IAutoMoviePlanarRegion): number {
    return (holes ?? []).reduce((rest: number, hole: Ring): number =>
      rest - Math.abs(measureDoubledPlanarArea(hole)), Math.abs(measureDoubledPlanarArea(outer)));
  }
}
