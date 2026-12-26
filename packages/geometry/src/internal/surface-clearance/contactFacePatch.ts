import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";

/**
 * Extract the planar contact patch formed by the corners of box and hull solids that lie in
 * the contact plane (`y = 0` in `contact` coordinates), or `{ type: "point" }` when fewer
 * than three non-collinear corners lie in the plane.
 *
 * Coplanarity is tested within `64 * Number.EPSILON * max(1, |corner|, |contact.position|)`
 * to absorb binary64 rounding across two rigid frame transforms.
 *
 * @param contact Contact frame in the solids' frame, with `+Y` normal to the plane.
 * @param solids Solids of the link in that same frame.
 */
export function contactFacePatch(
  contact: IAutoMovieRigidTransform,
  solids: readonly IAutoMovieRigSolid[],
): IAutoMovieRigSurface {
  const toContact = prepareLocalPoint(contact);
  const corners: readonly IAutoMovieVector3[] = solids
    .flatMap((solid: IAutoMovieRigSolid): readonly IAutoMovieVector3[] => {
      if (solid.kind !== "box" && solid.kind !== "hull") return [];
      const toLink = preparePoint(solid.transform);
      const own: readonly IAutoMovieVector3[] =
        solid.kind === "hull"
          ? solid.points
          : [-1, 1].flatMap((x: number): readonly IAutoMovieVector3[] =>
              [-1, 1].flatMap((y: number): readonly IAutoMovieVector3[] =>
                [-1, 1].map(
                  (z: number): IAutoMovieVector3 => ({
                    x: x * solid.halfExtents.x,
                    y: y * solid.halfExtents.y,
                    z: z * solid.halfExtents.z,
                  }),
                ),
              ),
            );
      return own.map((corner: IAutoMovieVector3): IAutoMovieVector3 =>
        toContact(toLink(corner)),
      );
    })
    .filter((corner: IAutoMovieVector3): boolean => {
      const size: number = Math.max(
        1,
        AutoMovieGeometryVector3.length(corner),
        AutoMovieGeometryVector3.length(contact.position),
      );
      return Math.abs(corner.y) <= 64 * Number.EPSILON * size;
    });
  const outline: readonly IAutoMovieVector3[] =
    corners.length < 3 ? [] : prepareConvexHull2D()(corners);
  return outline.length < 3
    ? { type: "point" }
    : {
        type: "patch",
        outline: outline.map(({ x, z }: IAutoMovieVector3) => ({ x, z })),
      };
}
