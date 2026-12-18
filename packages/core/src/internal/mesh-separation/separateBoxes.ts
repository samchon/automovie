import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import type { IOrientedBox } from "./IOrientedBox";

/**
 * The axis that parts two turned boxes most.
 *
 * Projects both on the three face normals of each and on the nine products of
 * their edges, as `OBB.intersectsOBB` of three.js r187
 * (`examples/jsm/math/OBB.js`, MIT) does after Ericson, "Real-Time Collision
 * Detection", section 4.4.1. It keeps the gap where that test returns whether
 * one is open. Every unit axis bounds the distance from below, so only a product
 * of exactly parallel edges, which has no direction, is left out.
 *
 * @returns The gap along the axis, metres; a negative one is how deep they
 *   overlap along the axis where they do least.
 */
export function separateBoxes(
  left: IOrientedBox,
  right: IOrientedBox,
): { gap: number; axis: IAutoMovieVector3 } {
  const between: IAutoMovieVector3 = {
    x: right.center.x - left.center.x,
    y: right.center.y - left.center.y,
    z: right.center.z - left.center.z,
  };
  let gap: number = Number.NEGATIVE_INFINITY;
  let axis: IAutoMovieVector3 = left.axes[0];
  const offer = (normal: IAutoMovieVector3): void => {
    const apart: number =
      Math.abs(dot(between, normal)) -
      reachBox(left, normal) -
      reachBox(right, normal);
    if (apart <= gap) return;
    gap = apart;
    axis = normal;
  };
  for (const normal of [...left.axes, ...right.axes]) offer(normal);
  for (const a of left.axes)
    for (const b of right.axes) {
      const across: IAutoMovieVector3 = cross(a, b);
      const size: number = length(across);
      if (size !== 0) offer(scale(across, 1 / size));
    }
  return { gap, axis };
}

/** Half the length of a box's shadow on a unit axis. */
function reachBox({ axes, half }: IOrientedBox, axis: IAutoMovieVector3): number {
  return (
    half.x * Math.abs(dot(axes[0], axis)) +
    half.y * Math.abs(dot(axes[1], axis)) +
    half.z * Math.abs(dot(axes[2], axis))
  );
}
