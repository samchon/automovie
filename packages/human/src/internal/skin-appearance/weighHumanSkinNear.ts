import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IHumanSkinSurface } from "./IHumanSkinSurface";

/**
 * Weigh how near every vertex lies to any of the named joints, one on a joint and falling off
 * as a bell over the given reach.
 *
 * @param joints Pattern of the names of the joints.
 * @param reach Distance at which the weight has fallen to `1 / e`, metres.
 */
export function weighHumanSkinNear(
  { skin, positions }: Pick<IHumanSkinSurface, "positions" | "skin">,
  joints: RegExp,
  reach: number,
): Float32Array {
  const near: readonly IAutoMovieResolvedBone[] = skin.restBones.filter(
    ({ bone }: IAutoMovieResolvedBone): boolean => joints.test(bone),
  );
  const out: Float32Array = new Float32Array(positions.length / 3);
  for (let v: number = 0; v < out.length; ++v) {
    let square: number = Infinity;
    for (const { worldPosition } of near)
      square = Math.min(
        square,
        (positions[3 * v]! - worldPosition.x) ** 2 +
          (positions[3 * v + 1]! - worldPosition.y) ** 2 +
          (positions[3 * v + 2]! - worldPosition.z) ** 2,
      );
    out[v] = AutoMovieGeometryMath.exp(-square / (reach * reach));
  }
  return out;
}
