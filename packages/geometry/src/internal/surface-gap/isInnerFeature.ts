import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { differCarriers } from "./differCarriers";
import { holdsCorners } from "./holdsCorners";

/**
 * Tell whether an edge or a corner lies inside of one plane that the triangles around it share.
 *
 * Whatever is nearest to a place there has the vector of that plane, so such an edge or corner is no
 * feature of its own. An edge is inside when two level triangles lie on both of its sides, and a corner when
 * that is so for each edge that ends in it. A triangle that is missing among the faces leaves it a feature.
 *
 * @param faces Faces beside the way, among them those that can be the nearest there.
 */
export function isInnerFeature(
  { corners }: ISurfaceCarrier,
  faces: readonly ISurfaceCarrier[],
  from: number,
  to: number,
): boolean {
  const own: readonly ISurfaceCarrier[] = faces.filter((face) => holdsCorners(face.corners, corners));
  if (corners.length === 6) return isShared(corners);
  return own.length > 0 && own.every((face) => [0, 3, 6].every((at) => {
    const end: readonly number[] = face.corners.slice(at, at + 3);
    return holdsCorners(corners, end) || isShared([...corners, ...end]);
  }));

  function isShared(edge: readonly number[]): boolean {
    const [begin, end] = [placeAt(edge, 0), placeAt(edge, 3)];
    const sides: readonly { readonly face: ISurfaceCarrier; readonly side: IAutoMovieVector3 }[] = own.flatMap((face) => {
      if (!holdsCorners(face.corners, edge)) return [];
      const third: number = [0, 3, 6].find((at) => !holdsCorners(edge, face.corners.slice(at, at + 3)))!;
      return [{ face, side: cross(subtract(end, begin), subtract(placeAt(face.corners, third), begin)) }];
    });
    return sides.some((a, k) => sides.slice(k + 1).some(
      (b) => dot(a.side, b.side) < 0 && differCarriers(a.face, b.face, from, to) === null,
    ));
  }
}

function placeAt(corners: readonly number[], at: number): IAutoMovieVector3 {
  return { x: corners[at]!, y: corners[at + 1]!, z: corners[at + 2]! };
}
