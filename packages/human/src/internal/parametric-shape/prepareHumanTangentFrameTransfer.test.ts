import assert from "node:assert/strict";

import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import { describe, test } from "vitest";

import type { IHumanTangentFrameTargetDelta } from "./IHumanTangentFrameTargetDelta";
import type { IHumanTangentFrameTransfer } from "./IHumanTangentFrameTransfer";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";
import { prepareHumanTangentFrameTransfer } from "./prepareHumanTangentFrameTransfer";

/** Build a synthetic planar or curved grid patch for universal transport invariants. */
function buildCurvedPatch(
  nx: number,
  ny: number,
  radius: number,
): {
  positions: Float64Array;
  normals: Float64Array;
  indices: Uint32Array;
} {
  const count: number = nx * ny;
  const positions: Float64Array = new Float64Array(3 * count);
  for (let j: number = 0; j < ny; ++j) {
    const v: number = ny > 1 ? (j / (ny - 1) - 0.5) * 0.8 : 0;
    for (let i: number = 0; i < nx; ++i) {
      const u: number = nx > 1 ? (i / (nx - 1) - 0.5) * 0.8 : 0;
      const idx: number = j * nx + i;
      const cosV: number = Math.cos(v);
      positions[3 * idx] = radius * cosV * Math.cos(u);
      positions[3 * idx + 1] = radius * Math.sin(v);
      positions[3 * idx + 2] = radius * cosV * Math.sin(u);
    }
  }
  const indices: number[] = [];
  for (let j: number = 0; j + 1 < ny; ++j) {
    for (let i: number = 0; i + 1 < nx; ++i) {
      const a: number = j * nx + i;
      const b: number = a + 1;
      const c: number = a + nx;
      const d: number = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  const tri: Uint32Array = new Uint32Array(indices);
  const normals: Float64Array = new Float64Array(3 * count);
  computeHumanAreaWeightedNormals(positions, tri, normals);
  return { positions, normals, indices: tri };
}

/** Build a 3x3 Rodrigues rotation matrix around `axis` by `radians`. */
function rotationMatrix(
  axis: readonly [number, number, number],
  radians: number,
): readonly number[] {
  const len: number = Math.hypot(axis[0], axis[1], axis[2]);
  const x: number = axis[0] / len;
  const y: number = axis[1] / len;
  const z: number = axis[2] / len;
  const c: number = Math.cos(radians);
  const s: number = Math.sin(radians);
  const t: number = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

function mulMat3(
  m: readonly number[],
  vx: number,
  vy: number,
  vz: number,
): readonly [number, number, number] {
  return [
    m[0]! * vx + m[1]! * vy + m[2]! * vz,
    m[3]! * vx + m[4]! * vy + m[5]! * vz,
    m[6]! * vx + m[7]! * vy + m[8]! * vz,
  ];
}

describe("prepareHumanTangentFrameTransfer (#5154)", () => {
  test("satisfies zero-edit identity, SE(3) rigid equivariance and uniform scale equivariance", () => {
    const patch = buildCurvedPatch(5, 5, 0.1);
    const center: number = 12;
    const moved: number[] = [7, 11, center, 13, 17];
    const targetPositions: number[] = [];
    const targetNormals: number[] = [];
    for (const v of moved) {
      // Tangent + normal expression displacement and a slight normal tilt.
      const nx: number = patch.normals[3 * v]!;
      const ny: number = patch.normals[3 * v + 1]!;
      const nz: number = patch.normals[3 * v + 2]!;
      targetPositions.push(0.004 * nx + 0.002, -0.006, 0.004 * nz - 0.001);
      const tx: number = nx + 0.1;
      const ty: number = ny - 0.15;
      const tz: number = nz + 0.05;
      const tLen: number = Math.hypot(tx, ty, tz);
      targetNormals.push(tx / tLen - nx, ty / tLen - ny, tz / tLen - nz);
    }
    const target: IAutoMovieMeshMorphTarget = {
      name: "eyeBlink",
      indices: moved,
      positions: targetPositions,
      normals: targetNormals,
    };
    const transfer: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions: patch.positions,
        normals: patch.normals,
        indices: patch.indices,
        targets: [target],
      });

    // 1. Identity fast path reproduces neutral deltas bit-for-bit.
    const idOut: readonly IHumanTangentFrameTargetDelta[] = transfer.transfer(
      patch.positions,
      patch.normals,
      true,
    );
    const neutralPos: Float32Array = Float32Array.from(targetPositions);
    const neutralNorm: Float32Array = Float32Array.from(targetNormals);
    assert.deepEqual(Array.from(idOut[0]!.positions), Array.from(neutralPos));
    assert.deepEqual(Array.from(idOut[0]!.normals!), Array.from(neutralNorm));

    // 2. Non-identity call on unedited neutral positions agrees within 1e-6 m.
    const reEval: readonly IHumanTangentFrameTargetDelta[] = transfer.transfer(
      patch.positions,
      patch.normals,
      false,
    );
    assert.strictEqual(reEval[0]!.positions, idOut[0]!.positions);
    for (let i: number = 0; i < neutralPos.length; ++i)
      assert.ok(Math.abs(reEval[0]!.positions[i]! - neutralPos[i]!) < 1e-6);
    for (let i: number = 0; i < neutralNorm.length; ++i)
      assert.ok(Math.abs(reEval[0]!.normals![i]! - neutralNorm[i]!) < 1e-5);

    // 3. SE(3) rigid equivariance: R * P + t -> R * dp and R * dn.
    const rot: readonly number[] = rotationMatrix([1, 2, -1], 0.65);
    const shift: readonly [number, number, number] = [0.25, -0.4, 0.15];
    const rotPos: Float64Array = new Float64Array(patch.positions.length);
    const rotNorm: Float64Array = new Float64Array(patch.normals.length);
    for (let v: number = 0; v < patch.positions.length / 3; ++v) {
      const o: number = 3 * v;
      const p = mulMat3(
        rot,
        patch.positions[o]!,
        patch.positions[o + 1]!,
        patch.positions[o + 2]!,
      );
      rotPos[o] = p[0] + shift[0];
      rotPos[o + 1] = p[1] + shift[1];
      rotPos[o + 2] = p[2] + shift[2];
      const n = mulMat3(
        rot,
        patch.normals[o]!,
        patch.normals[o + 1]!,
        patch.normals[o + 2]!,
      );
      rotNorm[o] = n[0];
      rotNorm[o + 1] = n[1];
      rotNorm[o + 2] = n[2];
    }
    const rigidOut: readonly IHumanTangentFrameTargetDelta[] = transfer.transfer(
      rotPos,
      rotNorm,
    );
    for (let k: number = 0; k < moved.length; ++k) {
      const o: number = 3 * k;
      const expP = mulMat3(
        rot,
        neutralPos[o]!,
        neutralPos[o + 1]!,
        neutralPos[o + 2]!,
      );
      assert.ok(
        Math.hypot(
          rigidOut[0]!.positions[o]! - expP[0],
          rigidOut[0]!.positions[o + 1]! - expP[1],
          rigidOut[0]!.positions[o + 2]! - expP[2],
        ) < 1e-6,
        `SE(3) position delta ${k}`,
      );
      const expN = mulMat3(
        rot,
        neutralNorm[o]!,
        neutralNorm[o + 1]!,
        neutralNorm[o + 2]!,
      );
      assert.ok(
        Math.hypot(
          rigidOut[0]!.normals![o]! - expN[0],
          rigidOut[0]!.normals![o + 1]! - expN[1],
          rigidOut[0]!.normals![o + 2]! - expN[2],
        ) < 1e-5,
        `SE(3) normal delta ${k}`,
      );
    }

    // 4. Uniform scaling: s * P -> s * dp and dn unchanged.
    for (const s of [1.35, 0.72]) {
      const scaledPos: Float64Array = Float64Array.from(
        patch.positions,
        (x: number): number => x * s,
      );
      const scaledOut: readonly IHumanTangentFrameTargetDelta[] =
        transfer.transfer(scaledPos, patch.normals);
      for (let k: number = 0; k < moved.length; ++k) {
        const o: number = 3 * k;
        assert.ok(
          Math.hypot(
            scaledOut[0]!.positions[o]! - s * neutralPos[o]!,
            scaledOut[0]!.positions[o + 1]! - s * neutralPos[o + 1]!,
            scaledOut[0]!.positions[o + 2]! - s * neutralPos[o + 2]!,
          ) < 1e-6,
          `uniform scale ${s} position delta ${k}`,
        );
        assert.ok(
          Math.hypot(
            scaledOut[0]!.normals![o]! - neutralNorm[o]!,
            scaledOut[0]!.normals![o + 1]! - neutralNorm[o + 1]!,
            scaledOut[0]!.normals![o + 2]! - neutralNorm[o + 2]!,
          ) < 1e-5,
          `uniform scale ${s} normal delta ${k}`,
        );
      }
    }
  });

  test("preserves eyelid clearance over a scaled eye globe where world-space deltas penetrate", () => {
    // Spherical eyelid shell at r = 0.014 m covering a globe of r_globe = 0.012 m.
    // The blink delta rotates the upper lid rim down along the r = 0.014 m sphere,
    // staying 0.002 m clear of the globe at neutral.
    const lidRadius: number = 0.014;
    const globeRadius: number = 0.012;
    const patch = buildCurvedPatch(5, 5, lidRadius);
    const upperIdx: number = 17;
    const ux: number = patch.positions[3 * upperIdx]!;
    const uy: number = patch.positions[3 * upperIdx + 1]!;
    const uz: number = patch.positions[3 * upperIdx + 2]!;
    // Closed blink position rotates upper vertex down by 0.45 rad about Z on the same shell.
    const angle: number = -0.45;
    const closedX: number = ux * Math.cos(angle) - uy * Math.sin(angle);
    const closedY: number = ux * Math.sin(angle) + uy * Math.cos(angle);
    const closedZ: number = uz;
    const blinkDelta: readonly [number, number, number] = [
      closedX - ux,
      closedY - uy,
      closedZ - uz,
    ];

    const transfer: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions: patch.positions,
        normals: patch.normals,
        indices: patch.indices,
        targets: [
          {
            name: "eyeBlinkLeft",
            indices: [upperIdx],
            positions: [...blinkDelta],
            normals: null,
          },
        ],
      });

    // Shrink head/orbit by 0.70x: globe radius becomes 0.70 * 0.012 = 0.0084 m,
    // lid shell becomes 0.70 * 0.014 = 0.0098 m.
    const scale: number = 0.7;
    const shrunkPos: Float64Array = Float64Array.from(
      patch.positions,
      (x: number): number => x * scale,
    );
    const transported = transfer.transfer(shrunkPos, patch.normals)[0]!;
    const tx: number = shrunkPos[3 * upperIdx]! + transported.positions[0]!;
    const ty: number = shrunkPos[3 * upperIdx + 1]! + transported.positions[1]!;
    const tz: number = shrunkPos[3 * upperIdx + 2]! + transported.positions[2]!;
    const transportedRadius: number = Math.hypot(tx, ty, tz);
    // Transported blink stays on the scaled lid shell, clear of the scaled globe.
    assert.ok(
      Math.abs(transportedRadius - scale * lidRadius) < 1e-6,
      `transported lid stayed on shell (${transportedRadius} vs ${scale * lidRadius})`,
    );
    assert.ok(transportedRadius > scale * globeRadius + 0.001);

    // Contrast: untransported world delta misses the scaled shell and drops inside/past it.
    const rawRadius: number = Math.hypot(
      shrunkPos[3 * upperIdx]! + blinkDelta[0],
      shrunkPos[3 * upperIdx + 1]! + blinkDelta[1],
      shrunkPos[3 * upperIdx + 2]! + blinkDelta[2],
    );
    assert.ok(
      Math.abs(rawRadius - scale * lidRadius) > 5e-4,
      "untransported world delta must distort under head scaling",
    );
  });

  test("scales tangent and bitangent anisotropically while keeping target normals unit length", () => {
    // Planar quad grid in XY with +Z normal so T aligns with +X and B aligns with +Y.
    const positions: Float64Array = new Float64Array([
      0, 0, 0,
      0.1, 0, 0,
      0.2, 0, 0,
      0, 0.1, 0,
      0.1, 0.1, 0,
      0.2, 0.1, 0,
      0, 0.2, 0,
      0.1, 0.2, 0,
      0.2, 0.2, 0,
    ]);
    const indices: Uint32Array = new Uint32Array([
      0, 1, 4, 0, 4, 3,
      1, 2, 5, 1, 5, 4,
      3, 4, 7, 3, 7, 6,
      4, 5, 8, 4, 8, 7,
    ]);
    const normals: Float64Array = new Float64Array(positions.length);
    computeHumanAreaWeightedNormals(positions, indices, normals);

    const center: number = 4;
    const transfer: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions,
        normals,
        indices,
        targets: [
          {
            name: "mouthStretch",
            indices: [center],
            positions: [0.01, -0.02, 0.005],
            normals: [0.2, -0.1, Math.sqrt(1 - 0.04 - 0.01) - 1],
          },
        ],
      });

    // Stretch X by 1.44 and Y by 0.64 -> sqrt(1.44 * 0.64) = 0.96 along normal Z.
    const sx: number = 1.44;
    const sy: number = 0.64;
    const sn: number = Math.sqrt(sx * sy);
    const stretched: Float64Array = new Float64Array(positions.length);
    for (let v: number = 0; v < 9; ++v) {
      stretched[3 * v] = positions[3 * v]! * sx;
      stretched[3 * v + 1] = positions[3 * v + 1]! * sy;
      stretched[3 * v + 2] = positions[3 * v + 2]!;
    }
    const out = transfer.transfer(stretched, normals)[0]!;
    assert.ok(Math.abs(out.positions[0]! - 0.01 * sx) < 1e-6);
    assert.ok(Math.abs(out.positions[1]! - -0.02 * sy) < 1e-6);
    assert.ok(Math.abs(out.positions[2]! - 0.005 * sn) < 1e-6);
    // Displaced target normal remains unit length.
    const nx: number = normals[3 * center]! + out.normals![0]!;
    const ny: number = normals[3 * center + 1]! + out.normals![1]!;
    const nz: number = normals[3 * center + 2]! + out.normals![2]!;
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
  });

  test("tracks rotated anisotropic stretch and shear with zero frame twist under pure stretch", () => {
    const positions: Float64Array = new Float64Array([
      0, 0, 0,
      0.1, 0, 0,
      0.2, 0, 0,
      0, 0.1, 0,
      0.1, 0.1, 0,
      0.2, 0.1, 0,
      0, 0.2, 0,
      0.1, 0.2, 0,
      0.2, 0.2, 0,
    ]);
    const indices: Uint32Array = new Uint32Array([
      0, 1, 4, 0, 4, 3,
      1, 2, 5, 1, 5, 4,
      3, 4, 7, 3, 7, 6,
      4, 5, 8, 4, 8, 7,
    ]);
    const normals: Float64Array = new Float64Array(positions.length);
    computeHumanAreaWeightedNormals(positions, indices, normals);
    const center: number = 4;
    const baseDelta: readonly [number, number, number] = [0.012, -0.018, 0.004];
    const targetNormal: readonly [number, number, number] = [
      0.2,
      -0.1,
      Math.sqrt(1 - 0.04 - 0.01) - 1,
    ];
    const transfer: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions,
        normals,
        indices,
        targets: [
          {
            name: "cheekStretch",
            indices: [center],
            positions: [...baseDelta],
            normals: [...targetNormal],
          },
        ],
      });

    // Symmetric positive-definite 2D stretch rotated by theta (pure anisotropic
    // stretch with off-diagonal shear in XY and zero rotation):
    // S = R(theta) diag(l1, l2) R(-theta).
    const theta: number = 0.55;
    const c: number = Math.cos(theta);
    const s: number = Math.sin(theta);
    const l1: number = 1.5;
    const l2: number = 0.6;
    const a00: number = l1 * c * c + l2 * s * s;
    const a01: number = (l1 - l2) * c * s;
    const a11: number = l1 * s * s + l2 * c * c;
    const snPure: number = Math.sqrt(l1 * l2);
    const pureStretch: Float64Array = new Float64Array(positions.length);
    for (let v: number = 0; v < 9; ++v) {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      pureStretch[3 * v] = a00 * px + a01 * py;
      pureStretch[3 * v + 1] = a01 * px + a11 * py;
      pureStretch[3 * v + 2] = positions[3 * v + 2]!;
    }
    const pureOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      pureStretch,
      normals,
    )[0]!;
    assert.ok(
      Math.abs(pureOut.positions[0]! - (a00 * baseDelta[0] + a01 * baseDelta[1])) < 1e-6,
    );
    assert.ok(
      Math.abs(pureOut.positions[1]! - (a01 * baseDelta[0] + a11 * baseDelta[1])) < 1e-6,
    );
    assert.ok(Math.abs(pureOut.positions[2]! - snPure * baseDelta[2]) < 1e-6);
    // Pure symmetric stretch introduces zero tangent-frame twist on the normal.
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(pureOut.normals![k]! - targetNormal[k]!) < 1e-5);

    // Non-symmetric affine map in XY combining scale, shear and rotation.
    const f00: number = 1.25;
    const f01: number = 0.35;
    const f10: number = -0.15;
    const f11: number = 0.85;
    const detF: number = f00 * f11 - f01 * f10;
    const snShear: number = Math.sqrt(detF);
    const sheared: Float64Array = new Float64Array(positions.length);
    for (let v: number = 0; v < 9; ++v) {
      const px: number = positions[3 * v]!;
      const py: number = positions[3 * v + 1]!;
      sheared[3 * v] = f00 * px + f01 * py;
      sheared[3 * v + 1] = f10 * px + f11 * py;
      sheared[3 * v + 2] = positions[3 * v + 2]!;
    }
    const shearOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      sheared,
      normals,
    )[0]!;
    assert.ok(
      Math.abs(shearOut.positions[0]! - (f00 * baseDelta[0] + f01 * baseDelta[1])) < 1e-6,
    );
    assert.ok(
      Math.abs(shearOut.positions[1]! - (f10 * baseDelta[0] + f11 * baseDelta[1])) < 1e-6,
    );
    assert.ok(Math.abs(shearOut.positions[2]! - snShear * baseDelta[2]) < 1e-6);
    const nx: number = normals[3 * center]! + shearOut.normals![0]!;
    const ny: number = normals[3 * center + 1]! + shearOut.normals![1]!;
    const nz: number = normals[3 * center + 2]! + shearOut.normals![2]!;
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
  });

  test("preserves bilateral symmetry across mirrored meshes with permuted triangles", () => {
    const patch = buildCurvedPatch(5, 5, 0.1);
    const count: number = patch.positions.length / 3;
    const center: number = 12;
    const deltaL: readonly [number, number, number] = [0.003, -0.005, 0.004];
    const normalL: readonly [number, number, number] = [
      patch.normals[3 * center]! + 0.08,
      patch.normals[3 * center + 1]! - 0.12,
      patch.normals[3 * center + 2]! + 0.09,
    ];
    const nLenL: number = Math.hypot(normalL[0], normalL[1], normalL[2]);
    const dnL: readonly [number, number, number] = [
      normalL[0] / nLenL - patch.normals[3 * center]!,
      normalL[1] / nLenL - patch.normals[3 * center + 1]!,
      normalL[2] / nLenL - patch.normals[3 * center + 2]!,
    ];

    // Mirror across XY (z -> -z), reversing vertex order and flipping winding
    // so mirrored triangles keep outward normals and distinct index ordering.
    const mirrorPos: Float64Array = new Float64Array(patch.positions.length);
    for (let v: number = 0; v < count; ++v) {
      const mv: number = count - 1 - v;
      mirrorPos[3 * mv] = patch.positions[3 * v]!;
      mirrorPos[3 * mv + 1] = patch.positions[3 * v + 1]!;
      mirrorPos[3 * mv + 2] = -patch.positions[3 * v + 2]!;
    }
    const mirrorIdx: Uint32Array = new Uint32Array(patch.indices.length);
    for (let i: number = 0; i < patch.indices.length; i += 3) {
      const dst: number = patch.indices.length - 3 - i;
      mirrorIdx[dst] = count - 1 - patch.indices[i]!;
      mirrorIdx[dst + 1] = count - 1 - patch.indices[i + 2]!;
      mirrorIdx[dst + 2] = count - 1 - patch.indices[i + 1]!;
    }
    const mirrorNorm: Float64Array = new Float64Array(mirrorPos.length);
    computeHumanAreaWeightedNormals(mirrorPos, mirrorIdx, mirrorNorm);
    const mirrorCenter: number = count - 1 - center;

    const transferL: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions: patch.positions,
        normals: patch.normals,
        indices: patch.indices,
        targets: [
          {
            name: "smile",
            indices: [center],
            positions: [...deltaL],
            normals: [...dnL],
          },
        ],
      });
    const transferR: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions: mirrorPos,
        normals: mirrorNorm,
        indices: mirrorIdx,
        targets: [
          {
            name: "smile",
            indices: [mirrorCenter],
            positions: [deltaL[0], deltaL[1], -deltaL[2]],
            normals: [dnL[0], dnL[1], -dnL[2]],
          },
        ],
      });

    // Apply identical bilateral anisotropic scaling (sx, sy, sz).
    const editL: Float64Array = new Float64Array(patch.positions.length);
    const editR: Float64Array = new Float64Array(mirrorPos.length);
    for (let v: number = 0; v < count; ++v) {
      editL[3 * v] = patch.positions[3 * v]! * 1.18;
      editL[3 * v + 1] = patch.positions[3 * v + 1]! * 0.86;
      editL[3 * v + 2] = patch.positions[3 * v + 2]! * 1.32;
      editR[3 * v] = mirrorPos[3 * v]! * 1.18;
      editR[3 * v + 1] = mirrorPos[3 * v + 1]! * 0.86;
      editR[3 * v + 2] = mirrorPos[3 * v + 2]! * 1.32;
    }
    const editNormL: Float64Array = new Float64Array(editL.length);
    const editNormR: Float64Array = new Float64Array(editR.length);
    computeHumanAreaWeightedNormals(editL, patch.indices, editNormL);
    computeHumanAreaWeightedNormals(editR, mirrorIdx, editNormR);

    const outL: IHumanTangentFrameTargetDelta = transferL.transfer(
      editL,
      editNormL,
    )[0]!;
    const outR: IHumanTangentFrameTargetDelta = transferR.transfer(
      editR,
      editNormR,
    )[0]!;
    assert.ok(Math.abs(outL.positions[0]! - outR.positions[0]!) < 1e-6);
    assert.ok(Math.abs(outL.positions[1]! - outR.positions[1]!) < 1e-6);
    assert.ok(Math.abs(outL.positions[2]! + outR.positions[2]!) < 1e-6);
    assert.ok(Math.abs(outL.normals![0]! - outR.normals![0]!) < 1e-5);
    assert.ok(Math.abs(outL.normals![1]! - outR.normals![1]!) < 1e-5);
    assert.ok(Math.abs(outL.normals![2]! + outR.normals![2]!) < 1e-5);
  });

  test("clamps collapsed and extreme 1-rings while keeping target normals unit length", () => {
    const positions: Float64Array = new Float64Array([
      0, 0, 0,
      0.1, 0, 0,
      0.2, 0, 0,
      0, 0.1, 0,
      0.1, 0.1, 0,
      0.2, 0.1, 0,
      0, 0.2, 0,
      0.1, 0.2, 0,
      0.2, 0.2, 0,
    ]);
    const indices: Uint32Array = new Uint32Array([
      0, 1, 4, 0, 4, 3,
      1, 2, 5, 1, 5, 4,
      3, 4, 7, 3, 7, 6,
      4, 5, 8, 4, 8, 7,
    ]);
    const normals: Float64Array = new Float64Array(positions.length);
    computeHumanAreaWeightedNormals(positions, indices, normals);
    const center: number = 4;
    const transfer: IHumanTangentFrameTransfer =
      prepareHumanTangentFrameTransfer({
        positions,
        normals,
        indices,
        targets: [
          {
            name: "lipPress",
            indices: [center],
            positions: [0.01, -0.02, 0.005],
            normals: [0.2, -0.1, Math.sqrt(1 - 0.04 - 0.01) - 1],
          },
        ],
      });

    // 1. Sub-minimum isotropic shrink clamps to MIN_METRIC_SCALE = 0.1.
    const tiny: Float64Array = Float64Array.from(
      positions,
      (x: number): number => x * 0.01,
    );
    const tinyOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      tiny,
      normals,
    )[0]!;
    assert.ok(Math.abs(tinyOut.positions[0]! - 0.01 * 0.1) < 1e-6);
    assert.ok(Math.abs(tinyOut.positions[1]! - -0.02 * 0.1) < 1e-6);
    assert.ok(Math.abs(tinyOut.positions[2]! - 0.005 * 0.1) < 1e-6);

    // 2. One-axis collapse (sy = 0) clamps the collapsed eigenvalue to 0.1.
    const flatY: Float64Array = new Float64Array(positions.length);
    for (let v: number = 0; v < 9; ++v) {
      flatY[3 * v] = positions[3 * v]!;
      flatY[3 * v + 1] = 0.1;
      flatY[3 * v + 2] = positions[3 * v + 2]!;
    }
    const flatOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      flatY,
      normals,
    )[0]!;
    assert.ok(Math.abs(flatOut.positions[0]! - 0.01) < 1e-6);
    assert.ok(Math.abs(flatOut.positions[1]! - -0.02 * 0.1) < 1e-6);
    assert.ok(Math.abs(flatOut.positions[2]! - 0.005 * Math.sqrt(0.1)) < 1e-6);

    // 3. Full collapse to a single point falls back to MIN_METRIC_SCALE = 0.1.
    const collapsed: Float64Array = new Float64Array(positions.length);
    const colOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      collapsed,
      normals,
    )[0]!;
    assert.ok(Math.abs(colOut.positions[0]! - 0.01 * 0.1) < 1e-6);
    assert.ok(Math.abs(colOut.positions[1]! - -0.02 * 0.1) < 1e-6);
    assert.ok(Math.abs(colOut.positions[2]! - 0.005 * 0.1) < 1e-6);
    const nx: number = normals[3 * center]! + colOut.normals![0]!;
    const ny: number = normals[3 * center + 1]! + colOut.normals![1]!;
    const nz: number = normals[3 * center + 2]! + colOut.normals![2]!;
    assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);

    // 4. Extreme stretch above MAX_METRIC_SCALE = 10 clamps uniformly.
    const huge: Float64Array = Float64Array.from(
      positions,
      (x: number): number => x * 25,
    );
    const hugeOut: IHumanTangentFrameTargetDelta = transfer.transfer(
      huge,
      normals,
    )[0]!;
    assert.ok(Math.abs(hugeOut.positions[0]! - 0.01 * 10) < 1e-5);
    assert.ok(Math.abs(hugeOut.positions[1]! - -0.02 * 10) < 1e-5);
    assert.ok(Math.abs(hugeOut.positions[2]! - 0.005 * 10) < 1e-5);
  });

  test("rejects mismatched target.normals length on both dense and sparse targets", () => {
    const patch = buildCurvedPatch(3, 3, 0.1);
    assert.throws(
      () =>
        prepareHumanTangentFrameTransfer({
          positions: patch.positions,
          normals: patch.normals,
          indices: patch.indices,
          targets: [
            {
              name: "badDenseNormals",
              positions: new Float32Array(patch.positions.length),
              normals: new Float32Array(3),
            },
          ],
        }),
      /dense target "badDenseNormals" normal length mismatch/,
    );
    assert.throws(
      () =>
        prepareHumanTangentFrameTransfer({
          positions: patch.positions,
          normals: patch.normals,
          indices: patch.indices,
          targets: [
            {
              name: "badSparseNormals",
              indices: [0, 1],
              positions: [0, 0, 0, 0, 0, 0],
              normals: [0, 0, 0],
            },
          ],
        }),
      /sparse target "badSparseNormals" normal length mismatch/,
    );
  });
});
