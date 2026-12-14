import type { IAutoMovieQuaternion } from "@automovie/interface";

import { isAxial } from "./isAxial";

/**
 * A pure axial TRS matrix preserves horizontal lengths only when
 * hypot(1-2_y_y,2_y_w) is one. Near-unit admission permits shrinkage or
 * expansion, so those frames are omitted without an epsilon or quaternion
 * repair. Binary64 equality can also omit a mathematically unit authored
 * rotation after rounding.
 */
export function axialIsometry(rotation: IAutoMovieQuaternion): boolean {
  return (
    isAxial(rotation) &&
    Math.hypot(1 - 2 * rotation.y * rotation.y, 2 * rotation.y * rotation.w) ===
      1
  );
}
