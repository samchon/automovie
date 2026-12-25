import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { prepareSeparationHull } from "../shape-separation/prepareSeparationHull";
import { prepareSeparationRound } from "../shape-separation/prepareSeparationRound";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { listGroundCorners } from "./listGroundCorners";
import { listMeshCorners } from "./listMeshCorners";
import { packSurfaceGapParts } from "./packSurfaceGapParts";
import { packSurfaceGapTriangles } from "./packSurfaceGapTriangles";

/**
 * Prepare a solid of a link, or a surface that points describe, once for all readings of its gap.
 *
 * A solid stands in the frame of its link. A ground states metres of the world, so the frame that places
 * it is that of the world.
 *
 * @returns The surface with what was wrong with it, and `null` only where nothing of it is a surface.
 * @reference Ericson (2004), "Real-Time Collision Detection", §§6, 9.5;
 *   Gilbert, Johnson & Keerthi (1988), "A Fast Procedure for Computing the
 *   Distance Between Complex Objects in Three-Dimensional Space", IEEE J.
 *   Robotics and Automation 4(2) (convex separation cores and triangle BVH
 *   surface-gap preparation).
 */
export function prepareSurfaceGap(
  source: IAutoMovieRigSolid | ISurfaceGapPoints,
): IAutoMovieResult<ISurfaceGapBody, IAutoMovieGeometryError, ISurfaceGapBody | null> {
  const errors: IAutoMovieGeometryError[] = [];
  const tell = (finding: IAutoMovieGeometryError): void => void errors.push(
    finding,
  );
  const value: ISurfaceGapBody | null = read();
  if (value === null)
    errors.push(missGeometry("mesh", "Nothing here is a surface, so it has no gap from anything.", {
      path: "$input", value: source.kind, expected: "One point, one triangle with an area or a ground with an area at least", fix: "Give the surface that is meant.",
    }));
  return value !== null && errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  function read(): ISurfaceGapBody | null {
    if (source.kind === "points") {
      const { parts, radius, disc } = source;
      const cores: readonly ISeparationCore[] = parts.filter((points) => points.length > 0).map(
        (points) =>
          disc === null
            ? prepareSeparationHull(points, radius)
            : prepareSeparationRound(points, disc.axis, disc.radius, radius),
      );
      return cores.length === 0 ? null : packSurfaceGapParts(cores);
    }
    if (source.kind === "terrain") {
      const drawn = listGroundCorners(source.ground, tell);
      return drawn &&
        packSurfaceGapTriangles(drawn.corners, drawn);
    }
    if (source.kind !== "mesh")
      return packSurfaceGapParts([prepareSeparationCore(source)]);
    const { corners, holds, seeds } = listMeshCorners(source, tell);
    return corners.length === 0
      ? null
      : packSurfaceGapTriangles(corners, {
          holds,
          seeds,
          floor: null,
          spread: 0,
        });
  }
}
