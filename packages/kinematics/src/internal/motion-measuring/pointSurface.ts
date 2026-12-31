import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { PinnedFrame } from "../surface-touch/PinnedFrame";
import type { ISurfacePoints } from "./ISurfacePoints";
import { findSite } from "./findSite";
import { listSolids } from "./listSolids";

/**
 * The surface of the site that a frame names, in the axes of that frame, or `null` where it
 * has none that points and one radius describe.
 */
export function pointSurface(
  rig: IAutoMovieResolvedRig,
  { site, transform, pin }: PinnedFrame,
): ISurfacePoints | null {
  if (site < 0) return null;
  const { on, surface, rolls: stated } = findSite(rig, site);
  const local = on.type === "link" ? on.frame : pin;
  if (!local) return null;
  const back = AutoMovieGeometryQuaternion.inverse(transform.rotation);
  const seen = (
    place: IAutoMovieRigidTransform,
    points: readonly IAutoMovieVector3[],
  ): readonly IAutoMovieVector3[] =>
    points.map((point) =>
      AutoMovieGeometryQuaternion.rotateVector(
        back,
        AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.add(
            place.position,
            AutoMovieGeometryQuaternion.rotateVector(place.rotation, point),
          ),
          transform.position,
        ),
      ),
    );
  const turned = (
    place: IAutoMovieRigidTransform,
    axis: IAutoMovieVector3,
  ): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(
      back,
      AutoMovieGeometryQuaternion.rotateVector(place.rotation, axis),
    );
  const rolls: IAutoMovieVector3 | null = stated
    ? turned(local, stated)
    : null;
  if (surface.type === "point")
    return { points: seen(local, [{ x: 0, y: 0, z: 0 }]), radius: 0, disc: null, flat: false, rolls };
  if (surface.type === "line")
    return { points: seen(local, surface.points), radius: surface.radius, disc: null, flat: false, rolls };
  if (surface.type === "patch")
    return { points: seen(local, surface.outline.map(({ x, z }) => ({ x, y: 0, z }))), radius: 0, disc: null, flat: true, rolls };
  const solid: IAutoMovieRigSolid | undefined = listSolids(rig).find(
    (one) => one.solid.id === surface.solid,
  )?.solid;
  const shape = solid && pointSolid(solid);
  // A ground states world metres and has no such points.
  if (!shape || solid.kind === "terrain") return null;
  const { points, radius, disc = 0 } = shape;
  return {
    points: seen(solid.transform, points),
    radius,
    flat: false,
    rolls,
    disc: disc > 0
      ? { axis: turned(solid.transform, { x: 0, y: 1, z: 0 }), radius: disc }
      : null,
  };
}

/** The points, the radius around them and that of a disc square to `y` whose hull a solid is, in its own axes, or `null` for a ground. */
function pointSolid(
  solid: IAutoMovieRigSolid,
): { readonly points: readonly IAutoMovieVector3[]; readonly radius: number; readonly disc?: number } | null {
  switch (solid.kind) {
    case "sphere":
      return { points: [{ x: 0, y: 0, z: 0 }], radius: solid.radius };
    case "capsule":
      return {
        points: [-1, 1].map((side) => ({
          x: 0,
          y: side * solid.halfLength,
          z: 0,
        })),
        radius: solid.radius,
      };
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const sides: readonly number[] = [-1, 1];
      return {
        points: sides.flatMap((a) =>
          sides.flatMap((b) =>
            sides.map((c) => ({ x: a * x, y: b * y, z: c * z })),
          ),
        ),
        radius: 0,
      };
    }
    case "hull":
      return { points: solid.points, radius: 0 };
    case "mesh": {
      const { positions } = solid;
      return {
        points: Array.from({ length: positions.length / 3 }, (_, index) => ({
          x: positions[3 * index]!,
          y: positions[3 * index + 1]!,
          z: positions[3 * index + 2]!,
        })),
        radius: 0,
      };
    }
    case "cylinder":
      return {
        points: [-1, 1].map((side) => ({
          x: 0,
          y: side * solid.halfLength,
          z: 0,
        })),
        radius: 0,
        disc: solid.radius,
      };
    case "terrain":
      return null;
  }
}
