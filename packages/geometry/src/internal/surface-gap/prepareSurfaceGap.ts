import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { prepareSeparationHull } from "../shape-separation/prepareSeparationHull";
import { prepareSeparationRound } from "../shape-separation/prepareSeparationRound";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapPoints } from "./ISurfaceGapPoints";
import { listSurfaceTriangles } from "./listSurfaceTriangles";
import { missSurface } from "./missSurface";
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
      if (cores.length > 0) return packSurfaceGapParts(cores);
      tell(missSurface(source.kind));
      return null;
    }
    if (source.kind !== "terrain" && source.kind !== "mesh")
      return packSurfaceGapParts([prepareSeparationCore(source)]);
    const drawn: ReturnType<typeof listSurfaceTriangles> = listSurfaceTriangles(
      source,
      tell,
    );
    if (!drawn) return null;
    const body = packSurfaceGapTriangles(drawn.corners, drawn);
    if (source.kind !== "mesh") return body;
    const { position, rotation } = source.transform;
    if (position.x === 0 && position.y === 0 && position.z === 0 &&
      rotation.x === 0 && rotation.y === 0 && rotation.z === 0 && rotation.w === 1)
      return body;
    // Wrapping culls whole links before it asks for a gap. Keep that
    // enclosing ball in link space and the shared tree in mesh space.
    const [x, y, z] = body.centre;
    const turned = rotateVector(rotation, { x: x!, y: y!, z: z! });
    const centre = Float64Array.of(position.x + turned.x, position.y + turned.y, position.z + turned.z);
    const size = Math.abs(x!) + Math.abs(y!) + Math.abs(z!) + body.reach +
      Math.abs(position.x) + Math.abs(position.y) + Math.abs(position.z);
    // Cover the two cross products of the turn and the final addition.
    const reach = body.reach + 32 * (Number.EPSILON * size + Number.MIN_VALUE);
    return {
      ...body, centre, reach, local: body,
      frame: { position: { ...position }, rotation: { ...rotation } },
    };
  }
}
