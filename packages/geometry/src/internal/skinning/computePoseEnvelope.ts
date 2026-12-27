import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISkinEnvelopeInput } from "./ISkinEnvelopeInput";
import type { ISkinEnvelopeResult } from "./ISkinEnvelopeResult";
import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";

const DEFAULT_JOINT_STRIDE: number = 24;
const DEFAULT_GPU_RELATIVE_ERROR: number = 1 / 262144;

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
 * the palette, as the blend does.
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
  const relError: number = input.relativeError ?? DEFAULT_GPU_RELATIVE_ERROR;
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
    growth = square > 0 ? 1 / Math.sqrt(square) : Infinity;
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

  for (let i: number = 0; i < usedCount; ++i) {
    const o: number = used[i]! * jointStride;
    const invW: number =
      1 / (t[o + 3]! * cx + t[o + 7]! * cy + t[o + 11]! * cz + t[o + 15]!);
    imageX[i] =
      (t[o]! * cx + t[o + 4]! * cy + t[o + 8]! * cz + t[o + 12]!) * invW;
    imageY[i] =
      (t[o + 1]! * cx + t[o + 5]! * cy + t[o + 9]! * cz + t[o + 13]!) * invW;
    imageZ[i] =
      (t[o + 2]! * cx + t[o + 6]! * cy + t[o + 10]! * cz + t[o + 14]!) * invW;
    reaches[i] = 0;
  }

  for (let i: number = 0; i < usedCount; ++i) {
    const ix: number = imageX[i]!;
    const iy: number = imageY[i]!;
    const iz: number = imageZ[i]!;
    for (let j: number = i + 1; j < usedCount; ++j) {
      const dx: number = ix - imageX[j]!;
      const dy: number = iy - imageY[j]!;
      const dz: number = iz - imageZ[j]!;
      const distance: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance > reaches[i]!) reaches[i] = distance;
      if (distance > reaches[j]!) reaches[j] = distance;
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

  const r: number = input.restSphere.radius + morphMargin;
  let localReach: number = r;
  if (input.paletteMethod === "linear") {
    let norm: number = 1;
    for (let i: number = 0; i < usedCount; ++i) {
      const o: number = used[i]! * jointStride;
      let frobenius: number = 0;
      for (let rIdx: number = 0; rIdx < 3; ++rIdx)
        for (let cIdx: number = 0; cIdx < 3; ++cIdx) {
          const gram: number =
            t[o + rIdx * 4]! * t[o + cIdx * 4]! +
            t[o + rIdx * 4 + 1]! * t[o + cIdx * 4 + 1]! +
            t[o + rIdx * 4 + 2]! * t[o + cIdx * 4 + 2]!;
          const departure: number = gram - (rIdx === cIdx ? 1 : 0);
          frobenius += departure * departure;
        }
      const n: number = Math.sqrt(1 + Math.sqrt(frobenius));
      if (n > norm) norm = n;
    }
    localReach = r * norm;
  }

  const envX: number = imageX[anchor]!;
  const envY: number = imageY[anchor]!;
  const envZ: number = imageZ[anchor]!;
  const baseRadius: number = growth < Infinity
    ? localReach + spread * growth
    : 0;
  const centerNorm: number = hypotBinary64(envX, envY, envZ);
  const radius: number = growth < Infinity
    ? baseRadius + (centerNorm + baseRadius) * relError
    : Infinity;

  return {
    center: { x: envX, y: envY, z: envZ },
    radius,
    leastAlignment: least,
  };
}
