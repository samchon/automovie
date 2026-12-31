import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { rotateFractions } from "./rotateFractions";

/**
 * Compose link and solid without rounding an offset or either turn.
 * Only the ordinary coordinates passed to the surface witness are rounded.
 */
export function solidFrame(
  solid: ITraveller.ISolid,
  origin: readonly IMotionKeyFraction[],
  rotation: IAutoMovieQuaternion & { readonly arcComponents?: readonly IMotionKeyFraction[] },
): {
  readonly origin: readonly IMotionKeyFraction[];
  readonly rotation: IAutoMovieQuaternion;
} {
  if (solid.source.kind === "terrain") return { origin, rotation };
  const { position: { x, y, z }, rotation: local } = solid.source.transform;
  const centre = x === 0 && y === 0 && z === 0 ? origin :
    rotateFractions(rotation, [x, y, z].map(toMotionKeyFraction), false).map((v, i) => addMotionKeyFractions(v, origin[i]!));
  if (local.x === 0 && local.y === 0 && local.z === 0)
    return { origin: centre, rotation };
  if (!("arcComponents" in rotation) && rotation.x === 0 && rotation.y === 0 && rotation.z === 0)
    return { origin: centre, rotation: local };
  const a = rotation.arcComponents ?? [rotation.x, rotation.y, rotation.z, rotation.w].map(toMotionKeyFraction);
  const b = [local.x, local.y, local.z, local.w].map(toMotionKeyFraction);
  const product = (i: number, j: number) => multiplyMotionKeyFractions(a[i]!, b[j]!);
  const parts = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    return addMotionKeyFractions(addMotionKeyFractions(product(3, i), product(i, 3)), subtractMotionKeyFractions(product(j, k), product(k, j)));
  });
  parts.push(subtractMotionKeyFractions(product(3, 3), addMotionKeyFractions(addMotionKeyFractions(product(0, 0), product(1, 1)), product(2, 2))));
  const combined = {
    x: roundMotionKeyFraction(parts[0]!), y: roundMotionKeyFraction(parts[1]!), z: roundMotionKeyFraction(parts[2]!), w: roundMotionKeyFraction(parts[3]!),
    arcComponents: parts,
  };
  return { origin: centre, rotation: combined };
}
