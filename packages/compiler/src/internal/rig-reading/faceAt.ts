import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The face that solids have in the plane of a contact: their corners in that plane, around
 * once. It is a point where they span no area.
 *
 * @param contact The contact in the frame of the solids, `+Y` out of the plane.
 */
export function faceAt(
  contact: IAutoMovieRigidTransform,
  solids: readonly IAutoMovieRigSolid[],
): IAutoMovieRigSurface {
  const toContact = AutoMovieGeometryRigidTransform.prepareLocalPoint(contact);
  const corners: readonly IAutoMovieVector3[] = solids.flatMap((
    solid,
  ): readonly IAutoMovieVector3[] => {
    if (solid.kind !== "box" && solid.kind !== "hull") return [];
    const toLink = AutoMovieGeometryRigidTransform.preparePoint(solid.transform);
    const own: readonly IAutoMovieVector3[] = solid.kind === "hull"
      ? solid.points
      : [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((
        z,
      ): IAutoMovieVector3 => ({
        x: x * solid.halfExtents.x, y: y * solid.halfExtents.y, z: z * solid.halfExtents.z,
      }))));
    return own.map((corner) => toContact(toLink(corner)));
  }).filter((corner) => {
    // The corner went through two frames, so it lies off the plane by their rounding.
    const size: number = Math.max(
      1,
      AutoMovieGeometryVector3.length(corner),
      AutoMovieGeometryVector3.length(contact.position),
    );
    return Math.abs(corner.y) <= 64 * Number.EPSILON * size;
  });
  const outline: readonly IAutoMovieVector3[] = corners.length < 3
    ? []
    : AutoMovieGeometryMath.prepareConvexHull2D()(corners);
  return outline.length < 3
    ? { type: "point" }
    : { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) };
}
