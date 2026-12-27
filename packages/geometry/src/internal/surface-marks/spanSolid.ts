import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { ISpan } from "./ISpan";

/** Prepare the box around a solid for every place of its link. */
export function spanSolid(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
): (place: IAutoMovieRigidTransform) => ISpan {
  const { position, rotation }: IAutoMovieRigidTransform = solid.transform;
  // Points with a ball around each of them hold every kind of solid.
  const points: readonly number[][] = pointsOf(solid).map(([x, y, z]) => {
    const turned: IAutoMovieVector3 = rotateVector(rotation, {
      x: x!,
      y: y!,
      z: z!,
    });
    return [position.x + turned.x, position.y + turned.y, position.z + turned.z];
  });
  const radius: number = solid.kind === "sphere" || solid.kind === "capsule"
    ? solid.radius
    : 0;
  return (place) => {
    const least: number[] = [Infinity, Infinity, Infinity];
    const most: number[] = [-Infinity, -Infinity, -Infinity];
    for (const [x, y, z] of points) {
      const at: IAutoMovieVector3 = rotateVector(place.rotation, {
        x: x!,
        y: y!,
        z: z!,
      });
      for (
        const [axis, value] of
        [place.position.x + at.x, place.position.y + at.y, place.position.z + at.z].entries()
      ) {
        least[axis] = Math.min(least[axis]!, value - radius);
        most[axis] = Math.max(most[axis]!, value + radius);
      }
    }
    return { least, most };
  };
}

function pointsOf(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
): readonly (readonly number[])[] {
  switch (solid.kind) {
    case "sphere":
      return [[0, 0, 0]];
    case "capsule":
      return [
        [0, -solid.halfLength, 0],
        [0, solid.halfLength, 0],
      ];
    case "cylinder":
      return corners(solid.radius, solid.halfLength, solid.radius);
    case "box":
      return corners(
        solid.halfExtents.x,
        solid.halfExtents.y,
        solid.halfExtents.z,
      );
    case "hull":
      return solid.points.map(({ x, y, z }) => [x, y, z]);
    case "mesh":
      return Array.from({ length: solid.positions.length / 3 }, (_, point) => [
        solid.positions[3 * point]!,
        solid.positions[3 * point + 1]!,
        solid.positions[3 * point + 2]!,
      ]);
  }
}

function corners(
  x: number,
  y: number,
  z: number,
): readonly (readonly number[])[] {
  return [-x, x].flatMap((a) =>
    [-y, y].flatMap((b) => [-z, z].map((c) => [a, b, c])),
  );
}
