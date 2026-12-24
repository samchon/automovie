import type {
  IAutoMovieCamera,
  IAutoMovieProjectToNdc,
} from "@automovie/interface";

import type { IBodyInFrame } from "./IBodyInFrame";

/**
 * Judge where a body stands against the picture from its projected vertices.
 *
 * A body whose vertices are all inside the view is inside. A body with every
 * vertex beyond one and the same side of the view, its near and far limits
 * included, is outside. Any other body is across an edge. A large face can
 * cross a corner of the view with every vertex outside, so such a body counts
 * as across, never as outside.
 */
export function placeBodyInFrame(
  points: readonly IAutoMovieProjectToNdc.IResult[],
  camera: Pick<IAutoMovieCamera, "near" | "far">,
): IBodyInFrame {
  const beyond: number[] = [0, 0, 0, 0, 0, 0];
  let inside: number = 0;
  let margin: number = Number.POSITIVE_INFINITY;
  for (const { ndcX, ndcY, depth } of points) {
    // The picture coordinates turn over behind the camera. Times the depth
    // they are linear in space again and tell the side of each plane.
    const x: number = ndcX * depth;
    const y: number = ndcY * depth;
    const sides: boolean[] = [
      depth < camera.near,
      depth > camera.far,
      x < -depth,
      x > depth,
      y < -depth,
      y > depth,
    ];
    sides.forEach((side: boolean, index: number): void => {
      if (side) beyond[index] = beyond[index]! + 1;
    });
    if (sides.includes(true) === false) ++inside;
    if (depth >= camera.near)
      margin = Math.min(margin, 1 - Math.abs(ndcX), 1 - Math.abs(ndcY));
  }
  return {
    frame:
      points.length > 0 && inside === points.length
        ? "inside"
        : beyond.some((count: number): boolean => count === points.length)
          ? "outside"
          : "across",
    margin,
  };
}
