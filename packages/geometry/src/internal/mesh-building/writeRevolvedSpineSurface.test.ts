import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
