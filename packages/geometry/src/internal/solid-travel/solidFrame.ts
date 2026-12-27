import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { ARC_COMPONENTS } from "./ARC_COMPONENTS";
import type { ITraveller } from "./ITraveller";
import { rotateFractions } from "./rotateFractions";

/**
 * Compose link and solid without rounding an offset or either turn.
 * Only the ordinary coordinates passed to the surface witness are rounded.
 */
export function solidFrame(
  solid: ITraveller.ISolid,
  origin: readonly IMotionKeyFraction[],
  rotation: IAutoMovieQuaternion & { readonly [ARC_COMPONENTS]?: readonly IMotionKeyFraction[] },
): {
  readonly origin: readonly IMotionKeyFraction[];
  readonly rotation: IAutoMovieQuaternion;
} {
  if (solid.source.kind === "terrain") return { origin, rotation };
  const { position: { x, y, z }, rotation: local } = solid.source.transform;
  const centre = x === 0 && y === 0 && z === 0 ? origin :
    rotateFractions(rotation, [x, y, z].map(fraction), false).map((v, i) => add(v, origin[i]!));
  if (local.x === 0 && local.y === 0 && local.z === 0)
    return { origin: centre, rotation };
  if (!(ARC_COMPONENTS in rotation) && rotation.x === 0 && rotation.y === 0 && rotation.z === 0)
    return { origin: centre, rotation: local };
  const a = rotation[ARC_COMPONENTS] ?? [rotation.x, rotation.y, rotation.z, rotation.w].map(fraction);
  const b = [local.x, local.y, local.z, local.w].map(fraction);
  const product = (i: number, j: number) => multiply(a[i]!, b[j]!);
  const parts = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    return add(add(product(3, i), product(i, 3)), subtract(product(j, k), product(k, j)));
  });
  parts.push(subtract(product(3, 3), add(add(product(0, 0), product(1, 1)), product(2, 2))));
  const combined = {
    x: round(parts[0]!), y: round(parts[1]!), z: round(parts[2]!), w: round(parts[3]!),
    [ARC_COMPONENTS]: parts,
  };
  return { origin: centre, rotation: combined };
}
