import type { ISkinEnvelopeInput } from "./ISkinEnvelopeInput";
import type { ISkinEnvelopeResult } from "./ISkinEnvelopeResult";
import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";

const DEFAULT_JOINT_STRIDE: number = 24;
const DEFAULT_STRETCH_STRIDE: number = 12;
const DEFAULT_MINIMUM_ALIGNMENT: number = 0.25;
const DEFAULT_GPU_RELATIVE_ERROR: number = 1 / 262144;

/**
 * Compute the posed joint-only culling sphere from weighted joints' images of
 * the rest sphere's centre using caller-owned scratch arrays (`workspace`), or
 * return `null` when no useful bound follows (empty joint set or dual-quaternion
 * pairwise alignment `<= minimumAlignment`). The rotations keep the signs of
 * the palette, as the blend does.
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
  const stretchStride: number = input.stretchStride ?? DEFAULT_STRETCH_STRIDE;
  const minAlign: number = input.minimumAlignment ?? DEFAULT_MINIMUM_ALIGNMENT;
  const relError: number = input.relativeError ?? DEFAULT_GPU_RELATIVE_ERROR;
  const morphMargin: number = input.morphMargin ?? 0;

  let least: number = 1;
  if (input.paletteMethod === "dual-quaternion") {
    if (workspace.rotations.length < usedCount)
      workspace.rotations = new Uint32Array(usedCount);
    const rotations: Uint32Array = workspace.rotations;
    let count: number = 0;
    let px: number = 0;
    let py: number = 0;
    let pz: number = 0;
    let pw: number = 0;
    for (let i: number = 0; i < usedCount; ++i) {
      const a: number = used[i]! * jointStride + 16;
      const x: number = t[a]!;
      const y: number = t[a + 1]!;
      const z: number = t[a + 2]!;
      const w: number = t[a + 3]!;
      if (
        count !== 0 &&
        x === px &&
        y === py &&
        z === pz &&
        w === pw
      )
        continue;
      px = x;
      py = y;
      pz = z;
      pw = w;
      rotations[count++] = a;
      for (let j: number = 0; j < count; ++j) {
        const b: number = rotations[j]!;
        const dot: number =
          x * t[b]! + y * t[b + 1]! + z * t[b + 2]! + w * t[b + 3]!;
        if (dot < least) {
          if (dot <= minAlign) return null;
          least = dot;
        }
      }
    }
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
  let localReach: number;
  if (input.paletteMethod === "dual-quaternion") {
    const s: Float64Array | null = input.stretch;
    if (s === null) {
      localReach = r;
    } else {
      let grow: number = 0;
      let shift: number = 0;
      for (let i: number = 0; i < usedCount; ++i) {
        const o: number = used[i]! * stretchStride;
        let frobenius: number = 0;
        for (let row: number = 0; row < 3; ++row)
          for (let col: number = 0; col < 3; ++col) {
            const departure: number =
              s[o + row * 4 + col]! - (row === col ? 1 : 0);
            frobenius += departure * departure;
          }
        const g: number = Math.sqrt(frobenius);
        if (g > grow) grow = g;
        const sh: number = Math.hypot(
          s[o]! * cx + s[o + 1]! * cy + s[o + 2]! * cz + s[o + 3]! - cx,
          s[o + 4]! * cx + s[o + 5]! * cy + s[o + 6]! * cz + s[o + 7]! - cy,
          s[o + 8]! * cx + s[o + 9]! * cy + s[o + 10]! * cz + s[o + 11]! - cz,
        );
        if (sh > shift) shift = sh;
      }
      localReach = r * (1 + grow) + shift;
    }
  } else {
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
  const baseRadius: number = localReach + spread / least;
  const centerNorm: number = Math.hypot(envX, envY, envZ);
  const radius: number = baseRadius + (centerNorm + baseRadius) * relError;

  return {
    center: { x: envX, y: envY, z: envZ },
    radius,
    leastAlignment: least,
  };
}
