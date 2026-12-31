import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { upperSum } from "../shape-separation/upperSum";
import type { ISkinEnvelopeInput } from "./ISkinEnvelopeInput";
import type { ISkinEnvelopeResult } from "./ISkinEnvelopeResult";
import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";

const DEFAULT_JOINT_STRIDE: number = 24;

/**
 * The rounding of a reader that blends in binary64, relative to the largest coordinate. A blend of
 * up to eight joints and its transform take fewer than 64 roundings of 2^-53. Each further joint
 * adds a product and a sum.
 */
function binary64ErrorOf(widest: number): number {
  return (32 + Math.max(0, widest - 8)) * Number.EPSILON;
}

/**
 * Compute the posed joint-only culling sphere from weighted joints' images of
 * the rest sphere's centre using caller-owned scratch arrays (`workspace`), or
 * return `null` for a skin without joints.
 *
 * A blend of dual quaternions divides by the length of its rotation `b`, so a
 * vertex goes at most `spread / |b|` from the image of the anchor joint. With `m`
 * the least product of two rotations that one vertex blends, `n` the most joints
 * of a vertex and weights that sum to one, `|b|^2 >= m + (1 - m) / n`, because the
 * squares of `n` weights sum to at least `1 / n`. Where that is not above zero the
 * rotations can cancel, so the radius is infinite. The rotations keep the signs of
 * the palette, as the blend does. A reader that lets one joint alone move a cancelled
 * vertex stays within `spread` of the anchor, which is no more than `spread / |b|`.
 *
 * `relativeError` is the rounding `e` of the reader's blend where `|b|` is one. The
 * reader's sum of rotations is off by `u`, and that of the dual parts by `u` times
 * their size. The translation divides by the sum, so it is off by at most
 * `2 u (|a| + spread / |b| + |c|) / |b'|`. Here `a` is the image of the anchor, `c` the
 * rest centre and `b'` the reader's own sum. The turn of a rest point is off by at most
 * `2 u (|c| + reach) / |b|`. So the radius grows by
 * `e (|a| + spread / |b| + reach + 2 |c|) / |b|`. For `n` influences `u` is at most
 * `n + 1` roundings and `e` counts `64 + 2 (n - 8)`, so `u` is below half of `e`. Where
 * `|b|` is no longer than `4 e`, the radius is infinite, because the direction of the
 * reader's sum fades there. Above it `|b'|` is at least seven eighths of `|b|`, and `e`
 * covers both errors and the roundings after the division. With a zero error the radius
 * holds only up to rounding. Absent, the error is that of a reader in binary64. A reader
 * in another precision states its own.
 *
 * @reference L. Kavan, S. Collins, J. Zara and C. O'Sullivan, "Geometric Skinning with Approximate Dual Quaternion Blending", ACM Transactions on Graphics 27(4), 2008: the blend. The bound of its divisor is derived here.
 */
export function computePoseEnvelope(
  input: ISkinEnvelopeInput,
  workspace: ISkinEnvelopeWorkspace,
): ISkinEnvelopeResult | null {
  const used: Int32Array = input.usedJoints;
  const usedCount: number = used.length;
  if (usedCount === 0) return null;

  const t: Float64Array = input.palette;
  const jointStride: number = input.jointStride ?? DEFAULT_JOINT_STRIDE;
  const relError: number = input.relativeError ?? binary64ErrorOf(input.widest ?? usedCount);
  const morphMargin: number = input.morphMargin ?? 0;

  let least: number = 1;
  let growth: number = 1;
  function meet(first: number, second: number): void {
    const a: number = first * jointStride + 16;
    const b: number = second * jointStride + 16;
    least = Math.min(
      least,
      t[a]! * t[b]! + t[a + 1]! * t[b + 1]! + t[a + 2]! * t[b + 2]! + t[a + 3]! * t[b + 3]!,
    );
  }
  if (input.paletteMethod === "dual-quaternion") {
    const pairs: Int32Array | undefined = input.pairs;
    if (pairs !== undefined)
      for (let i: number = 0; i < pairs.length; i += 2)
        meet(pairs[i]!, pairs[i + 1]!);
    else
      for (let i: number = 1; i < usedCount; ++i)
        for (let j: number = 0; j < i; ++j) meet(used[i]!, used[j]!);
    const square: number = least + (1 - least) / (input.widest ?? usedCount);
    // A dot product of two unit rotations has four products and three
    // sums. A lower bound within that rounding interval cannot exclude
    // cancellation. Identical rotations have exact unit growth.
    const lower = least === 1 ? 1 : square - 8 * Number.EPSILON;
    // A sum within the reader's rounding has no direction that a finite radius could bound.
    growth = lower > 16 * relError * relError ? 1 / Math.sqrt(lower) : Infinity;
  }

  if (workspace.reaches.length < usedCount) {
    workspace.imageX = new Float64Array(usedCount);
    workspace.imageY = new Float64Array(usedCount);
    workspace.imageZ = new Float64Array(usedCount);
    workspace.reaches = new Float64Array(usedCount);
  }
  const imageX: Float64Array = workspace.imageX;
  const imageY: Float64Array = workspace.imageY;
  const imageZ: Float64Array = workspace.imageZ;
  const reaches: Float64Array = workspace.reaches;
  const cx: number = input.restSphere.center.x;
  const cy: number = input.restSphere.center.y;
  const cz: number = input.restSphere.center.z;

  let norm = 1;
  let changing = 0;
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < usedCount; ++i) {
    const o = used[i]! * jointStride;
    const ax = t[o]!, ay = t[o + 1]!, az = t[o + 2]!;
    const bx = t[o + 4]!, by = t[o + 5]!, bz = t[o + 6]!;
    const dx = t[o + 8]!, dy = t[o + 9]!, dz = t[o + 10]!;
    const invW = 1 / (t[o + 3]! * cx + t[o + 7]! * cy + t[o + 11]! * cz + t[o + 15]!);
    const x = (ax * cx + bx * cy + dx * cz + t[o + 12]!) * invW;
    const y = (ay * cx + by * cy + dy * cz + t[o + 13]!) * invW;
    const z = (az * cx + bz * cy + dz * cz + t[o + 14]!) * invW;
    imageX[i] = x;
    imageY[i] = y;
    imageZ[i] = z;
    if (x !== imageX[0]) changing |= 1;
    if (y !== imageY[0]) changing |= 2;
    if (z !== imageZ[0]) changing |= 4;
    reaches[i] = 0;
    if (input.paletteMethod === "linear") {
      // The symmetric Gram matrix needs only six distinct products.
      const aa = ax * ax + ay * ay + az * az - 1;
      const bb = bx * bx + by * by + bz * bz - 1;
      const dd = dx * dx + dy * dy + dz * dz - 1;
      const ab = ax * bx + ay * by + az * bz;
      const ad = ax * dx + ay * dy + az * dz;
      const bd = bx * dx + by * dy + bz * dz;
      const square = aa * aa + bb * bb + dd * dd + 2 * (ab * ab + ad * ad + bd * bd);
      const frobenius = square < Infinity ? Math.sqrt(square) :
        hypotBinary64(hypotBinary64(aa, bb, dd), Math.SQRT2 * hypotBinary64(ab, ad, bd));
      norm = Math.max(norm, Math.sqrt(1 + frobenius));
    }
  }
  // On a line parallel to a coordinate axis, either extreme realizes
  // the farthest point for every anchor. Keep the same first tie.
  if (changing === 1 || changing === 2 || changing === 4) {
    const line = changing === 1 ? imageX : changing === 2 ? imageY : imageZ;
    for (let i = 0; i < usedCount; ++i) {
      low = Math.min(low, line[i]!);
      high = Math.max(high, line[i]!);
    }
    for (let i = 0; i < usedCount; ++i)
      reaches[i] = Math.max(line[i]! - low, high - line[i]!);
  } else if (changing) {
    // A reach only grows with the images it is measured to. Once it meets the
    // least whole one so far, the joint cannot replace that anchor. The image
    // farthest from the joint before is likely to show it first.
    let bound: number = Infinity;
    let far: number = 0;
    for (let i: number = 0; i < usedCount; ++i) {
      const first: number = far;
      let reach: number = reaches[i]!;
      for (let step: number = -1; step < usedCount && reach < bound; ++step) {
        const j: number = step < 0 ? first : step;
        if (j === i) continue;
        const distance: number = hypotBinary64(
          imageX[i]! - imageX[j]!, imageY[i]! - imageY[j]!, imageZ[i]! - imageZ[j]!,
        );
        if (distance > reaches[j]!) reaches[j] = distance;
        if (distance > reach) {
          reach = distance;
          far = j;
        }
      }
      reaches[i] = reach;
      if (reach < bound) bound = reach;
    }
  }

  let anchor: number = 0;
  let spread: number = reaches[0]!;
  for (let k: number = 1; k < usedCount; ++k) {
    const reach: number = reaches[k]!;
    if (reach < spread) {
      spread = reach;
      anchor = k;
    }
  }

  const r = upperSum(input.restSphere.radius, morphMargin);
  const localReach = r === 0 ? 0 : r * norm;
  const envX: number = imageX[anchor]!;
  const envY: number = imageY[anchor]!;
  const envZ: number = imageZ[anchor]!;
  const baseRadius = growth < Infinity ? upperSum(localReach, spread * growth) : Infinity;
  // The reader's rounding grows by the division through a short sum. Two of its terms
  // read the rest centre: the translation that carries it back and the turn of the point.
  const drawnError = growth * relError;
  const centerNorm = hypotBinary64(envX, envY, envZ);
  const restNorm = 2 * norm * hypotBinary64(cx, cy, cz);
  // Scale before addition. An infinite intermediate sum times zero
  // would otherwise turn a valid unbounded envelope into NaN.
  const radius = relError === 0 || baseRadius === Infinity
    ? baseRadius
    : upperSum(baseRadius, upperSum(
        upperSum(centerNorm * drawnError, baseRadius * drawnError), restNorm * drawnError,
      ));

  return {
    center: { x: envX, y: envY, z: envZ },
    radius,
    leastAlignment: least,
  };
}
