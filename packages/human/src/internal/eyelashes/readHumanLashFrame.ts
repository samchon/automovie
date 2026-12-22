import type { IHumanLashRoot } from "./IHumanLashRoot";
import { readHumanLashTangent } from "./readHumanLashTangent";

/**
 * Write the frame of one bound lash on the current skin.
 *
 * Root and tangent come from `readHumanLashTangent`. The outward axis is the
 * part normal to the tangent of the chord across the lid margin from its
 * posterior point to the root. The tarsal margin rolls with the lid, so the
 * chord follows a blink, a squint and any corrective on either edge. The
 * third axis is their cross product, signed out of the fissure. A root bound to
 * the pocket's wall takes that third axis from the wall and the outward one
 * from the cross product. Its shaft stands on the lid's front edge.
 *
 * @param positions Skin positions, three per vertex, metres.
 * @param root The binding.
 * @param out Receives root, tangent, outward and away axes, three each.
 * @returns The chord's length normal to the tangent, metres, or zero when
 *   the tangent or the chord is degenerate.
 */
export function readHumanLashFrame(
  positions: ArrayLike<number>,
  root: Pick<IHumanLashRoot, "edge" | "weight" | "posterior" | "posteriorWeight" | "away" | "wall" | "front" | "frontWeight">,
  out: Float64Array,
): number {
  if (!readHumanLashTangent(positions, root.edge, root.weight, out)) return 0;
  const [p, q]: readonly [number, number] = root.posterior;
  const w: number = root.posteriorWeight;
  const vx: number = out[0]! -
    (positions[3 *
    p]! +
    w * (positions[3 *
    q]! -
    positions[3 *
    p]!));
  const vy: number = out[1]! -
    (positions[3 * p +
    1]! +
    w * (positions[3 * q +
    1]! -
    positions[3 * p +
    1]!));
  const vz: number = out[2]! -
    (positions[3 * p +
    2]! +
    w * (positions[3 * q +
    2]! -
    positions[3 * p +
    2]!));
  const tx: number = out[3]!;
  const ty: number = out[4]!;
  const tz: number = out[5]!;
  const along: number = vx * tx + vy * ty + vz * tz;
  const fx: number = vx - along * tx;
  const fy: number = vy - along * ty;
  const fz: number = vz - along * tz;
  const depth: number = Math.hypot(fx, fy, fz);
  // Detect overflow from projecting the lid-margin chord.
  if (depth <= 0 || depth === Infinity) return 0;
  if (root.wall === true) {
    out[9] = -fx / depth;
    out[10] = -fy / depth;
    out[11] = -fz / depth;
    out[6] = root.away * (out[10]! * tz - out[11]! * ty);
    out[7] = root.away * (out[11]! * tx - out[9]! * tz);
    out[8] = root.away * (out[9]! * ty - out[10]! * tx);
    if (root.front !== undefined) {
      const share: number = root.frontWeight!;
      const from: number = 3 * root.front[0];
      const to: number = 3 * root.front[1];
      for (let k: number = 0; k < 3; ++k)
        out[k] = positions[from + k]! + share * (positions[to + k]! - positions[from + k]!);
    }
    return depth;
  }
  out[6] = fx / depth;
  out[7] = fy / depth;
  out[8] = fz / depth;
  // t and f are orthonormal, so t x f is a unit vector.
  out[9] = root.away * (ty * out[8]! - tz * out[7]!);
  out[10] = root.away * (tz * out[6]! - tx * out[8]!);
  out[11] = root.away * (tx * out[7]! - ty * out[6]!);
  return depth;
}
