import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRestingFace } from "./IRestingFace";

/**
 * Find the face on which a part rests on a flat board below it.
 *
 * Seen from the side, a board touches the convex outline of the part along an edge. The
 * longest edge below is the one on which it rests. The points of a measured face lie on
 * one line up to rounding, which can break the edge, so the face takes in every point
 * that rounding alone keeps from it.
 *
 * @param points The points of the part, in the frame that the answer has too.
 * @param down Unit direction out of the part toward the board.
 * @param ahead Unit direction square to `down`.
 */
export function restingFace(
  points: readonly IAutoMovieVector3[],
  down: IAutoMovieVector3,
  ahead: IAutoMovieVector3,
): IRestingFace {
  const side: readonly IAutoMovieVector3[] = points.map((point) => ({
    x: V.dot(point, ahead),
    y: 0,
    z: -V.dot(point, down),
  }));
  const outline: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(
    side,
  );
  let longest: number = 0;
  let along: IAutoMovieVector3 | null = null;
  let start: IAutoMovieVector3 | null = null;
  outline.forEach((from, index): void => {
    // The outline runs counter-clockwise, so its lower edges are those that run ahead.
    const way: IAutoMovieVector3 = V.subtract(outline[(index + 1) % outline.length]!, from);
    const length: number = V.length(way);
    if (way.x <= 0 || length <= longest) return;
    longest = length;
    along = V.scale(way, 1 / length);
    start = from;
  });
  if (along === null || start === null)
    throw new Error("A part without an extent ahead has no face to rest on.");
  const { x: forth, z: rise }: IAutoMovieVector3 = along;
  const outward: number = rise * (start as IAutoMovieVector3).x -
    forth * (start as IAutoMovieVector3).z;
  const slack: number = 2 *
    AutoMovieGeometryPlanarGeometry.planarRounding(side.map((
    { x, z },
  ) => ({ x, y: z })));
  const touched: readonly number[] = side.flatMap(({ x, z }) =>
    outward - (rise * x - forth * z) <= slack ? [forth * x + rise * z] : [],
  );
  const [least, most] = [Math.min(...touched), Math.max(...touched)];

  const normal: IAutoMovieVector3 = V.add(
    V.scale(down, forth),
    V.scale(ahead, rise),
  );
  const front: IAutoMovieVector3 = V.subtract(
    V.scale(ahead, forth),
    V.scale(down, rise),
  );
  const across: IAutoMovieVector3 = V.cross(normal, front);
  const widths: readonly number[] = points.map((point) => V.dot(point, across));
  const [left, right] = [Math.min(...widths), Math.max(...widths)];
  return {
    frame: {
      position: V.add(
        V.add(V.scale(normal, outward), V.scale(front, (least + most) / 2)),
        V.scale(across, (left + right) / 2),
      ),
      rotation: AutoMovieGeometryRotationOperations.aimPlane(
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        normal,
        front,
        0,
      ),
    },
    width: right - left,
    length: most - least,
  };
}
