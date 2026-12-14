import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { axialIsometry } from "./axialIsometry";

/**
 * Where each bone rests on the model's own vertical axis, above its origin.
 *
 * A bone is on that axis when it and every bone above it rest with no sideways
 * displacement and no turn out of the vertical, which is exactly when adding up
 * the chain's heights gives the bone's real resting height. A bone that fails
 * either test, has nonunit scale or nonisometric yaw, or has an omitted parent,
 * is absent: its parts are then not measured, which costs the gate a column and
 * never gives it a wrong one.
 *
 * Resolved by repeated passes rather than by walking parents, because bones are
 * not required to be listed above their children, and a chain that never
 * resolves because a parent is missing, off-axis or cyclic simply stops adding
 * heights instead of needing a separate cycle guard.
 */
export function axialBoneHeights(
  skeleton: IAutoMovieSkeleton | null,
): Map<AutoMovieHumanoidBone, number> {
  const heights: Map<AutoMovieHumanoidBone, number> = new Map<
    AutoMovieHumanoidBone,
    number
  >();
  const axial: IAutoMovieBone[] = (skeleton?.bones ?? []).filter(
    (bone: IAutoMovieBone): boolean =>
      bone.rest.translation.x === 0 &&
      bone.rest.translation.z === 0 &&
      axialIsometry(bone.rest.rotation) &&
      bone.rest.scale.x === 1 &&
      bone.rest.scale.y === 1 &&
      bone.rest.scale.z === 1,
  );
  let settled: boolean = true;
  while (settled) {
    settled = false;
    for (const bone of axial) {
      if (heights.has(bone.bone)) continue;
      const above: number | undefined =
        bone.parent === null ? 0 : heights.get(bone.parent);
      if (above === undefined) continue;
      heights.set(bone.bone, above + bone.rest.translation.y);
      settled = true;
    }
  }
  return heights;
}
