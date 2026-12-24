import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurfacePoints } from "./ISurfacePoints";
import { findSite } from "./findSite";
import { listSolids } from "./listSolids";

/**
 * The surface of the site that a frame names, in the axes of that frame, or `null` where it
 * has none that points and one radius describe.
 */
export function pointSurface(rig: IAutoMovieResolvedRig, { site, transform }: IAutoMovieResolvedFrameFixed): ISurfacePoints | null {
  if (site < 0) return null;
  const { on, surface } = findSite(rig, site);
  if (on.type !== "link") return null;
  const seen = (place: IAutoMovieRigidTransform, points: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] => {
    const back = AutoMovieGeometryQuaternion.inverse(transform.rotation);
    return points.map((point) =>
      AutoMovieGeometryQuaternion.rotateVector(
        back,
        AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.add(place.position, AutoMovieGeometryQuaternion.rotateVector(place.rotation, point)),
          transform.position,
        ),
      ),
    );
  };
  if (surface.type === "point") return { points: seen(on.frame, [{ x: 0, y: 0, z: 0 }]), radius: 0, flat: false };
  if (surface.type === "line") return { points: seen(on.frame, surface.points), radius: surface.radius, flat: false };
  if (surface.type === "patch")
    return { points: seen(on.frame, surface.outline.map(({ x, z }) => ({ x, y: 0, z }))), radius: 0, flat: true };
  const solid: IAutoMovieRigSolid | undefined = listSolids(rig).find((one) => one.solid.id === surface.solid)?.solid;
  const shape = solid && pointSolid(solid);
  // A ground states world metres and has no such points.
  return shape && solid.kind !== "terrain" ? { points: seen(solid.transform, shape.points), radius: shape.radius, flat: false } : null;
}

/** The points and the radius whose hull a solid is, in its own axes, or `null` for a round end that no point describes. */
function pointSolid(solid: IAutoMovieRigSolid): Omit<ISurfacePoints, "flat"> | null {
  switch (solid.kind) {
    case "sphere":
      return { points: [{ x: 0, y: 0, z: 0 }], radius: solid.radius };
    case "capsule":
      return { points: [-1, 1].map((side) => ({ x: 0, y: side * solid.halfLength, z: 0 })), radius: solid.radius };
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const sides: readonly number[] = [-1, 1];
      return { points: sides.flatMap((a) => sides.flatMap((b) => sides.map((c) => ({ x: a * x, y: b * y, z: c * z })))), radius: 0 };
    }
    case "hull":
      return { points: solid.points, radius: 0 };
    case "mesh": {
      const { positions } = solid;
      return {
        points: Array.from({ length: positions.length / 3 }, (_, index) => ({
          x: positions[3 * index]!, y: positions[3 * index + 1]!, z: positions[3 * index + 2]!,
        })),
        radius: 0,
      };
    }
    case "cylinder":
    case "terrain":
      return null;
  }
}
