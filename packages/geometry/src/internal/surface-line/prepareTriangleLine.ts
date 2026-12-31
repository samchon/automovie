import type {
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { castRayHierarchy } from "../mesh-ray-query/castRayHierarchy";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";

/** Prepare triangles, nine numbers each, counterclockwise from outside. */
export function prepareTriangleLine(corners: Float64Array): ISurfaceLineBody {
  const hierarchy: IRayHierarchy = buildRayHierarchy(
    corners,
    Uint32Array.from({ length: corners.length / 3 }, (_, corner) => corner),
  );
  const cast = castRayHierarchy(hierarchy);
  const corner = (at: number): IAutoMovieVector3 => ({
    x: corners[at]!,
    y: corners[at + 1]!,
    z: corners[at + 2]!,
  });
  const normalOf = (triangle: number): IAutoMovieVector3 => {
    const one: IAutoMovieVector3 = corner(9 * triangle);
    return normalize(
      cross(
        subtract(corner(9 * triangle + 3), one),
        subtract(corner(9 * triangle + 6), one),
      ),
    );
  };
  return {
    crossings: (from, along, start) => {
      const { x, y, z }: IAutoMovieVector3 = addScaled(from, along, start);
      return cast.allHits([x, y, z], [along.x, along.y, along.z], Infinity).map(
        ({ distance, triangle }) => ({
          distance: start + distance,
          normal: normalOf(triangle),
        }),
      );
    },
    approach: (from, along, sunk) => {
      const { x, y, z } = addScaled(from, along, -sunk);
      const origin = [x, y, z];
      const direction = [along.x, along.y, along.z];
      // The shifted interval ends at twice the sinking depth. Start the
      // second inclusive query at its successor so an outgoing hit on the
      // boundary cannot hide the next meeting.
      const end = 2 * sunk;
      const near = cast.allHits(origin, direction, end);
      if (end < Number.MAX_VALUE) {
        const next = cast.nearestDetailed(origin, direction, Infinity, adjacentFloat64(end, true));
        if (next !== null) near.push(next);
      }
      return near.map(({ distance, triangle }) => ({
        distance: -sunk + distance,
        normal: normalOf(triangle),
      }));
    },
    first: (from, along) => {
      // Where two triangles are met at once the lower number counts, as in the whole list.
      const hit: IAutoMovieDetailedMeshRayHit | null = cast.nearestDetailed(
        [from.x, from.y, from.z],
        [along.x, along.y, along.z],
        Infinity,
      );
      return hit === null
        ? null
        : { distance: hit.distance, normal: normalOf(hit.triangle) };
    },
    bend: () => new Float64Array(9),
  };
}
