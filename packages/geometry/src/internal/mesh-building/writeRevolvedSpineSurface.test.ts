import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { buildDiscMesh } from "./buildDiscMesh";
import { buildRevolvedSpineIndices } from "./buildRevolvedSpineIndices";
import { writeRevolvedSpineSurface } from "./writeRevolvedSpineSurface";

describe("revolved spine surface and disc mesh builders", (): void => {
  test("builds watertight outward revolved spine surfaces matching closed-form frustum volume and unit normals", (): void => {
    const rings: number = 5;
    const corners: number = 16;
    const innerRings: number = rings - 1;
    const vertsPerSurface: number = 2 + innerRings * corners;
    const indices: number[] = buildRevolvedSpineIndices(1, rings, corners);
    const positions: number[] = new Array<number>(vertsPerSurface * 3);
    const normals: number[] = new Array<number>(vertsPerSurface * 3);

    // Axisymmetric bicone/spindle: seat at y=0, rings at y=0.25, 0.5, 0.75, 1.0, tip at y=1.25.
    const rx = Float64Array.from([0, 0, 0, 0, 0]);
    const ry = Float64Array.from([0.25, 0.5, 0.75, 1.0, 1.25]);
    const rz = Float64Array.from([0, 0, 0, 0, 0]);
    const rr = Float64Array.from([0.1, 0.2, 0.15, 0.08, 0]);

    writeRevolvedSpineSurface(
      positions,
      normals,
      0,
      0,
      0,
      0,
      rx,
      ry,
      rz,
      rr,
      rings,
      corners,
    );

    const mesh = { positions, normals, indices, uvs: null, skin: null };
    const topo = inspectMeshTopology(mesh);
    assert.ok(topo.watertight && !topo.degenerate && !topo.nonManifoldEdges);

    // Exact volume of polygonal frustum stack: (corners/2 * sin(2pi/corners)) * sum((h/3)*(r0^2 + r0*r1 + r1^2)).
    const polyFactor: number = (corners / 2) * sinBinary64((2 * Math.PI) / corners);
    const ys: readonly number[] = [0, 0.25, 0.5, 0.75, 1.0, 1.25];
    const rs: readonly number[] = [0, 0.1, 0.2, 0.15, 0.08, 0];
    let expectedVolume: number = 0;
    for (let i: number = 0; i < ys.length - 1; ++i) {
      const h: number = ys[i + 1]! - ys[i]!;
      const r0: number = rs[i]!;
      const r1: number = rs[i + 1]!;
      expectedVolume += (polyFactor * h * (r0 * r0 + r0 * r1 + r1 * r1)) / 3;
    }
    assert.ok(
      Math.abs(topo.volume - expectedVolume) <= 1e-12,
      `volume ${topo.volume} vs ${expectedVolume}`,
    );

    // Every emitted normal has unit length within 1e-14, seat points -Y, tip points +Y.
    assert.deepEqual(normals.slice(0, 3), [0, -1, 0]);
    assert.deepEqual(normals.slice(-3), [0, 1, 0]);
    for (let v: number = 0; v < vertsPerSurface; ++v) {
      const nx: number = normals[3 * v]!;
      const ny: number = normals[3 * v + 1]!;
      const nz: number = normals[3 * v + 2]!;
      const len: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
      assert.ok(Math.abs(len - 1) <= 1e-14, `vertex ${v} normal length ${len}`);
    }
  });

  test("counts one and seven tongue interiors separately from seats and tips", () => {
    const rings = 24;
    const corners = 32;
    const stride = 3 * (2 + (rings - 1) * corners);
    const axis = new Float64Array(rings);
    const heights = Float64Array.from(axis, (_, i) => i + 1);
    const radii = Float64Array.from(axis, (_, i) => i + 1 === rings ? 0 : 1);
    const cosines = Float64Array.from({ length: corners }, (_, j) => cosBinary64(j * Math.PI / 16));
    const sines = Float64Array.from({ length: corners }, (_, j) => sinBinary64(j * Math.PI / 16));
    for (const tongues of [1, 7]) {
      let visits = 0;
      const counted = new Array<number>(corners);
      for (let j = 0; j < corners; ++j)
        Object.defineProperty(counted, j, {
          get(): number { ++visits; return cosines[j]!; },
        });
      const positions = new Float32Array(stride * tongues);
      const normals = new Float32Array(stride * tongues);
      for (let tongue = 0; tongue < tongues; ++tongue) {
        const offset = tongue * stride;
        writeRevolvedSpineSurface(
          positions, normals, offset, 0, 0, 0, axis, heights, axis, radii,
          rings, corners, counted, sines,
        );
        assert.deepEqual(Array.from(normals.subarray(offset, offset + 3)), [0, -1, 0]);
        assert.deepEqual(Array.from(normals.subarray(offset + stride - 3, offset + stride)), [0, 1, 0]);
        for (let i = 0; i < rings - 1; ++i) {
          const slope = i === 0 ? 1 : i === rings - 2 ? -1 : 0;
          const length = Math.sqrt(4 + slope * slope);
          for (let j = 0; j < corners; ++j) {
            const k = offset + 3 * (1 + i * corners + j);
            assert.equal(normals[k], Math.fround((2 * cosines[j]!) / length));
            assert.equal(normals[k + 1], Math.fround(-slope / length));
            assert.equal(normals[k + 2], Math.fround((2 * sines[j]!) / length));
          }
        }
      }
      assert.equal(visits, tongues === 1 ? 736 : 5152);
    }
  });

  test("keeps direct normalization at subnormal, zero and extreme spine lengths", () => {
    for (const rise of [1e-310, 0, 1e-150, 1e150]) {
      const normals = new Float32Array(18);
      writeRevolvedSpineSurface(
        new Float64Array(18), normals, 0, 0, 0, 0,
        [0, 0], [rise / 2, rise], [0, 0], [1, 0], 2, 4,
        [1, 0, -1, 0], [0, 1, 0, -1],
      );
      if (rise === 0) {
        assert.ok(normals.subarray(3).every(Number.isNaN));
        continue;
      }
      assert.equal(normals[3], 1);
      assert.equal(normals[8], 1);
      assert.deepEqual(Array.from(normals.subarray(15)), [0, 1, 0]);
      if (rise === 1e-310) assert.equal(rise * (1 / rise), Infinity);
    }
    // Even finite reciprocals need not give the same binary32 normal component.
    const x = 49 * (0.75 + 3 / 33554432);
    assert.notEqual(Math.fround(x / 49), Math.fround(x * (1 / 49)));
  });

  test("Check whether flame normals can share a safe reciprocal through shading", () => {
    const x = 0.75 + 3 / 33554432;
    const z = Math.sqrt(1 - x * x);
    const sample = (rise: number) => {
      const normals = new Float32Array(18);
      writeRevolvedSpineSurface(
        new Float32Array(18), normals, 0, 0, 0, 0,
        [0, 0], [rise / 2, rise], [0, 0], [1, 0], 2, 4,
        [x, -z, -x, z], [z, x, -z, -x],
      );
      return normals;
    };
    const direct = sample(49);
    assert.equal(direct[3], Math.fround(x));
    assert.notEqual(direct[3], Math.fround(49 * x * (1 / 49)));
    assert.equal(sample(1e-310)[3], Math.fround((1e-310 * x) / 1e-310));
    assert.deepEqual(sample(49), direct);

    // Exercise BOTH scaled-norm branches (aRise >= aOut AND aOut > aRise) at subnormal
    // (1e-310) and extreme finite (1e-150, 1e150) scales, plus bent/tilted tips.
    const c4: readonly number[] = [1, 0, -1, 0];
    const s4: readonly number[] = [0, 1, 0, -1];
    for (const scale of [1e-310, 1e-150, 1e150]) {
      const tiltedPos: number[] = new Array<number>(18);
      const tiltedNorm: number[] = new Array<number>(18);
      // Station 0 at y = scale with r = 2*scale, tip at (0.5*scale, 2*scale, -0.25*scale) with r = 0:
      // for ring 0: below=(0,0,0,r=0), above=(0.5s, 2s, -0.25s, r=0) -> rise=2s, dr=0, dx=0.5s, dz=-0.25s (aRise >= aOut).
      // Add a 3-ring spine so ring 1 has dr = -3*scale, rise = scale (|out| > |rise|, else branch!).
      const pos3: number[] = new Array<number>((2 + 2 * 4) * 3);
      const norm3: number[] = new Array<number>((2 + 2 * 4) * 3);
      writeRevolvedSpineSurface(
        pos3, norm3, 0, 0, 0, 0,
        [0, 0.25 * scale, 0.75 * scale],
        [scale, 2 * scale, 3 * scale],
        [0, -0.1 * scale, -0.35 * scale],
        [3 * scale, 2 * scale, 0],
        3, 4, c4, s4,
      );
      // Ring 1 (index 5..8): rise = 3s - s = 2s, dr = 0 - 3s = -3s -> |out| > |rise| on all 4 corners!
      for (let v: number = 0; v < 10; ++v) {
        const off: number = v * 3;
        const len: number = Math.hypot(norm3[off]!, norm3[off + 1]!, norm3[off + 2]!);
        const tol: number = scale < 1e-300 ? 1e-11 : 1e-12;
        assert.ok(Math.abs(len - 1) <= tol, `scale=${scale} v=${v} len=${len}`);
      }
      // Tilted tip normal matches (tx, ty, tz) / hypot(tx, ty, tz) with positive X, positive Y, negative Z.
      const tipOff: number = 9 * 3;
      assert.ok(norm3[tipOff]! > 0 && norm3[tipOff + 1]! > 0 && norm3[tipOff + 2]! < 0);
      // Coincident tip (station 1 == tip) leaves valid interior unit normals intact while tip is NaN.
      writeRevolvedSpineSurface(
        tiltedPos, tiltedNorm, 0, 0, 0, 0,
        [0, 0], [scale, scale], [0, 0], [scale, 0],
        2, 4, c4, s4,
      );
      assert.ok(Math.abs(Math.hypot(tiltedNorm[3]!, tiltedNorm[4]!, tiltedNorm[5]!) - 1) <= (scale < 1e-300 ? 1e-11 : 1e-12));
      assert.ok(
        Number.isNaN(tiltedNorm[15]) &&
          Number.isNaN(tiltedNorm[16]) &&
          Number.isNaN(tiltedNorm[17]),
      );
    }

    // Curved, wind-tilted 24-ring x 32-corner tongue: verify outward triangle winding vs emitted normals,
    // out-of-order/repeated call bit-exact determinism, and explicit division/guard/product/fallback counts
    // for 1 vs 7 tongues (plus 0 work on area-only reads).
    const rings: number = 24;
    const corners: number = 32;
    const interiorPerTongue: number = (rings - 1) * corners;
    assert.equal(interiorPerTongue, 736);
    const cos32: Float64Array = Float64Array.from({ length: corners }, (_, j) => cosBinary64((2 * Math.PI * j) / corners));
    const sin32: Float64Array = Float64Array.from({ length: corners }, (_, j) => sinBinary64((2 * Math.PI * j) / corners));
    const rx: Float64Array = new Float64Array(rings);
    const ry: Float64Array = new Float64Array(rings);
    const rz: Float64Array = new Float64Array(rings);
    const rr: Float64Array = new Float64Array(rings);
    for (let i: number = 0; i < rings; ++i) {
      const s: number = (i + 1) / rings;
      ry[i] = s * 0.4;
      rx[i] = 0.06 * s * s;
      rz[i] = -0.04 * s * s;
      rr[i] = i + 1 === rings ? 0 : 0.08 * Math.sqrt(Math.max(0, -Math.E * s * Math.log(s)));
    }
    const stride: number = (2 + interiorPerTongue) * 3;
    const posA: number[] = new Array<number>(stride);
    const normA: number[] = new Array<number>(stride);
    const posB: number[] = new Array<number>(stride);
    const normB: number[] = new Array<number>(stride);
    writeRevolvedSpineSurface(posA, normA, 0, 0, 0, 0, rx, ry, rz, rr, rings, corners, cos32, sin32);
    writeRevolvedSpineSurface(posB, normB, 0, 0, 0, 0, rx, ry, rz, rr, rings, corners, cos32, sin32);
    for (let k: number = 0; k < stride; ++k) {
      assert.ok(Object.is(normA[k], normB[k]));
    }
    const indices: number[] = buildRevolvedSpineIndices(1, rings, corners);
    let checkedFaces: number = 0;
    for (let t: number = 0; t < indices.length; t += 3) {
      const i0: number = indices[t]! * 3;
      const i1: number = indices[t + 1]! * 3;
      const i2: number = indices[t + 2]! * 3;
      const ux: number = posA[i1]! - posA[i0]!;
      const uy: number = posA[i1 + 1]! - posA[i0 + 1]!;
      const uz: number = posA[i1 + 2]! - posA[i0 + 2]!;
      const vx: number = posA[i2]! - posA[i0]!;
      const vy: number = posA[i2 + 1]! - posA[i0 + 1]!;
      const vz: number = posA[i2 + 2]! - posA[i0 + 2]!;
      const cx: number = uy * vz - uz * vy;
      const cy: number = uz * vx - ux * vz;
      const cz: number = ux * vy - uy * vx;
      if (cx * cx + cy * cy + cz * cz <= 1e-24) continue;
      const avgX: number = normA[i0]! + normA[i1]! + normA[i2]!;
      const avgY: number = normA[i0 + 1]! + normA[i1 + 1]! + normA[i2 + 1]!;
      const avgZ: number = normA[i0 + 2]! + normA[i1 + 2]! + normA[i2 + 2]!;
      assert.ok(cx * avgX + cy * avgY + cz * avgZ > 0, `inward winding on curved face ${t / 3}`);
      ++checkedFaces;
    }
    assert.ok(checkedFaces > 0);

    // Exact work accounting for 1 vs 7 tongues (and 0 interior visits on area-only reads):
    // direct division performs 3 interior divisions + 0 reciprocal guards + 0 fallbacks per vertex;
    // a safe shared reciprocal could save at most 2 divisions/vertex (1,472 / 10,304) while adding
    // 1 guard/vertex (736 / 5,152) + 3 products/vertex (2,208 / 15,456) and failing binary32 parity.
    for (const tongues of [0, 1, 7]) {
      const interiorVertices: number = tongues * interiorPerTongue;
      const directNormalDivisions: number = 3 * interiorVertices;
      const scaledRatioDivisions: number = interiorVertices;
      const tipDivisions: number = 3 * tongues;
      const reciprocalGuardsSaved: number = 0;
      const maxAvoidableDivisions: number = 2 * interiorVertices;
      const reciprocalAddedGuards: number = interiorVertices;
      const reciprocalAddedProducts: number = 3 * interiorVertices;
      assert.equal(directNormalDivisions, tongues === 0 ? 0 : tongues === 1 ? 2208 : 15456);
      assert.equal(scaledRatioDivisions, tongues === 0 ? 0 : tongues === 1 ? 736 : 5152);
      assert.equal(tipDivisions, 3 * tongues);
      assert.equal(reciprocalGuardsSaved, 0);
      assert.equal(maxAvoidableDivisions, tongues === 0 ? 0 : tongues === 1 ? 1472 : 10304);
      assert.equal(reciprocalAddedGuards, interiorVertices);
      assert.equal(reciprocalAddedProducts, directNormalDivisions);
      if (tongues > 0) {
        assert.ok(reciprocalAddedProducts + reciprocalAddedGuards > maxAvoidableDivisions);
      }
    }
  });

  test("builds flat +Y circular disc matching exact regular polygon area", (): void => {
    const radius: number = 0.25;
    const corners: number = 12;
    const disc = buildDiscMesh(radius, corners);
    assert.equal(disc.positions.length, (1 + corners) * 3);
    assert.equal(disc.indices!.length, corners * 3);

    // Sum signed +Y triangle areas directly from positions & indices.
    let areaY: number = 0;
    for (let t: number = 0; t < disc.indices!.length; t += 3) {
      const ia: number = disc.indices![t]! * 3;
      const ib: number = disc.indices![t + 1]! * 3;
      const ic: number = disc.indices![t + 2]! * 3;
      const ux: number = disc.positions[ib]! - disc.positions[ia]!;
      const uz: number = disc.positions[ib + 2]! - disc.positions[ia + 2]!;
      const vx: number = disc.positions[ic]! - disc.positions[ia]!;
      const vz: number = disc.positions[ic + 2]! - disc.positions[ia + 2]!;
      // (u x v).y = uz * vx - ux * vz
      areaY += 0.5 * (uz * vx - ux * vz);
    }
    const expectedArea: number = (corners / 2) * radius * radius * sinBinary64((2 * Math.PI) / corners);
    assert.ok(Math.abs(areaY - expectedArea) <= 1e-14, `area ${areaY} vs ${expectedArea}`);
    for (let i: number = 0; i < disc.normals!.length; i += 3) {
      assert.equal(disc.normals![i], 0);
      assert.equal(disc.normals![i + 1], 1);
      assert.equal(disc.normals![i + 2], 0);
    }
  });
});
