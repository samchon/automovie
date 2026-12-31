import type { IAutoMovieTransform } from "@automovie/interface";

import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import type { IModelPlacement } from "./IModelPlacement";
import { solidInterval } from "./solidInterval";

/** Union of the material intervals on the positive site ray. Air and shared seams contribute nothing. */
export function siteThickness(
  frame: IAutoMovieTransform,
  piece: IModelPlacement,
): number {
  const intervals: [number, number, number, number][] = [];
  for (const form of piece.forms) {
    if (!form.solid)
      throw new RangeError("Through thickness requires solid geometry");
    const world = compose(piece.frame, form.frame);
    const local = prepareRelative({ position: world.translation, rotation: world.rotation })(
      {
        position: frame.translation,
        rotation: frame.rotation,
      },
    );
    const hit = solidInterval(
      form.solid,
      local.position,
      rotateVector(local.rotation, { x: 0, y: 1, z: 0 }),
    );
    if (hit) intervals.push([Math.max(0, hit.enter), hit.enter < 0 ? 0 : hit.enterTail, hit.exit, hit.exitTail]);
  }
  let last: number = 0;
  let tail = 0;
  let total: number = 0;
  for (const [a, low, b, high] of intervals.sort(([a, x], [b, y]) => a - b || x - y)) {
    if (b < last || (b === last && high <= tail)) continue;
    total += a > last || (a === last && low > tail)
      ? (b - a) + (high - low)
      : (b - last) + (high - tail);
    last = b;
    tail = high;
  }
  // Sum of ray intervals can overflow to Infinity.
  if (total <= 0 || total === Infinity)
    throw new RangeError("No material along the site ray");
  return total;
}
