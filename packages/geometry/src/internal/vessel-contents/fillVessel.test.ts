import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { atanBinary64, tanBinary64 } from "../binary64/binary64Operations";
import { cutBelow } from "./cutBelow";
import { fillVessel } from "./fillVessel";
import { measureBelow } from "./measureBelow";

describe("fillVessel.surfaces", (): void => {
  test("the first strict loss uses adjacent five-degree rows even if capacity recovers", () => {
    const about = { x: 0, y: 0, z: 1 };
    const box = (width: number) => AutoMovieGeometryVesselContents.prepare({
      positions: Array.from({ length: 8 }, (_, i) => [
        i & 1 ? width : 0, i & 2 ? 1 : 0, i & 4 ? 1 : 0,
      ]).flat(),
      indices: [
        0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
        2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
      ],
    });
    const room = box(1);
    const tangent = (degrees: number) => tanBinary64(degrees * Math.PI / 180);
    assert.equal(room.tilts(about, { x: 0, y: 2.5, z: 0 })(1), 55);
    const tilt = room.tilts(about, { x: 0.25, y: 0.75, z: 0 });
    const crossed: number = 100 + 5 * (0.2 - tangent(10)) / (tangent(15) - tangent(10));
    assert.ok(Math.abs(tilt(0.2) - crossed) <= 1e-11);
    assert.equal(tilt(0), 180);
    assert.equal(tilt(1), 0);
    assert.ok(Math.abs(tilt(0.2) - crossed) <= 1e-11);
    const lip = { x: 0, y: 1, z: 0 };
    const smooth: number = room.tilts(about, lip)(2 / 3);
    assert.ok(Math.abs(smooth - atanBinary64(2 / 3) * 180 / Math.PI) < 0.164);
    // At five degrees the retained cross section is a triangle of width cot(5°).
    const wide: number = box(64).tilts(about, lip)(0.5);
    assert.ok(Math.abs(wide - 2.5 / (1 - 1 / (128 * tangent(5)))) < 1e-11);
    assert.ok(wide - atanBinary64(1 / 64) * 180 / Math.PI > 0.5);
  });

  test("indexed boxes retain volume, fill and cuts when projected areas leave binary64", () => {
    const outward = [
      0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
      2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
    ];
    const up = { x: 0, y: 1, z: 0 };
    for (const width of [powerOfTwo(-600), powerOfTwo(600)])
      for (const faces of [outward, outward.slice().reverse()]) {
        const height: number = 1 / width;
        const vertices = Array.from({ length: 8 }, (_, i) => [
          i & 1 ? width : 0, i & 2 ? height : 0, i & 4 ? width : 0,
        ]).flat();
        const room = AutoMovieGeometryVesselContents.prepare({ positions: vertices, indices: faces });
        assert.equal(room.volume, width);
        const plane = room.surface({ share: 0.5, up });
        assert.equal(plane.height, height / 2);
        assert.equal(room.holds(up, { x: 0, y: height / 2, z: 0 }), 0.5);
        const { lid } = room.cut(plane);
        assert.equal(lid.length, 72);
        for (let i: number = 1; i < lid.length; i += 3)
          assert.equal(lid[i], height / 2);
      }
  });

  test("preparation reads each shared corner once across cuts and orientations", () => {
    for (const n of [4, 8]) {
      const vertices: number[] = [];
      const faces: number[] = [0, 1, 2, 0, 2, 3];
      for (let level: number = 0; level <= n; ++level) {
        vertices.push(-1, level, -1, 1, level, -1, 1, level, 1, -1, level, 1);
        if (level === n) break;
        for (let side: number = 0; side < 4; ++side) {
          const a: number = 4 * level + side;
          const b: number = 4 * level + (side + 1) % 4;
          faces.push(a, a + 4, b + 4, a, b + 4, b);
        }
      }
      const top: number = 4 * n;
      faces.push(top, top + 3, top + 2, top, top + 2, top + 1);
      let reads: number = 0;
      const source = new Proxy(vertices, {
        get(target, key) {
          if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
          return Reflect.get(target, key);
        },
      });
      const room = AutoMovieGeometryVesselContents.prepare({
        positions: source, indices: faces,
      });
      assert.equal(room.volume, 4 * n);
      for (const up of [{ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }]) {
        const plane = room.surface({ share: 0.5, up });
        assert.ok(Math.abs(plane.height - up.y * n / 2) < 1e-12);
        assert.ok(room.cut(plane).lid.length > 0);
      }
      assert.equal(reads, vertices.length);
      reads = 0;
      for (const index of faces)
        assert.equal(source[3 * index], vertices[3 * index]);
      assert.ok(reads > vertices.length);
    }
  });

  const positions: readonly number[] = [
    // Tapered frustum-like multi-slab prism: bottom square at y=0 ([-1,1]^2), mid at y=1, top at y=2
    -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1,
    -2, 1, -2, 2, 1, -2, 2, 1, 2, -2, 1, 2,
    -0.5, 2, -0.5, 0.5, 2, -0.5, 0.5, 2, 0.5, -0.5, 2, 0.5,
  ];
  const indices: readonly number[] = [
    // Bottom (y=0, outward -Y)
    0, 1, 2, 0, 2, 3,
    // Lower sides (0..3 -> 4..7)
    0, 4, 5, 0, 5, 1,
    1, 5, 6, 1, 6, 2,
    2, 6, 7, 2, 7, 3,
    3, 7, 4, 3, 4, 0,
    // Upper sides (4..7 -> 8..11)
    4, 8, 9, 4, 9, 5,
    5, 9, 10, 5, 10, 6,
    6, 10, 11, 6, 11, 7,
    7, 11, 8, 7, 8, 4,
    // Top (y=2, outward +Y)
    8, 11, 10, 8, 10, 9,
  ];

  test("matches single-query surface bit-for-bit across shares, tilts, repose angles and interleaved readers", (): void => {
    const room = fillVessel({ positions, indices });
    const standsA: { readonly up: IAutoMovieVector3; readonly repose?: number } = {
      up: { x: 0, y: 1, z: 0 },
    };
    const standsB: { readonly up: IAutoMovieVector3; readonly repose?: number } = {
      up: { x: Math.sin(0.6), y: Math.cos(0.6), z: 0 },
      repose: 15,
    };
    const readerA = room.surfaces(standsA);
    const readerB = room.surfaces(standsB);
    // Volumes of the lower and upper square frusta are 28/3 and 7.
    assert.ok(Math.abs(readerA(4 / 7).height - 1) < 1e-12);
    assert.ok(Math.abs(room.surface({ ...standsA, share: 4 / 7 }).height - 1) < 1e-12);
    const shares: readonly number[] = [0, 0.05, 0.125, 0.25, 0.5, 0.75, 0.875, 0.99, 1, 0.375];

    for (const share of shares) {
      const gotA = readerA(share);
      const refA = room.surface({ ...standsA, share });
      assert.ok(Object.is(gotA.height, refA.height), `A height mismatch at share ${share}`);
      assert.deepEqual(gotA.normal, refA.normal);

      const gotB = readerB(share);
      const refB = room.surface({ ...standsB, share });
      assert.ok(Object.is(gotB.height, refB.height), `B height mismatch at share ${share}`);
      assert.deepEqual(gotB.normal, refB.normal);
    }
  });

  test("hoists surface projection/sweep across repeated identical up/repose calls and invalidates on signed-zero or orientation change", (): void => {
    const room = fillVessel({ positions, indices });
    const shares: readonly number[] = [0.1, 0.25, 0.5, 0.75, 0.9];
    const upPos: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const upNegZero: IAutoMovieVector3 = { x: -0, y: 1, z: 0 };
    const refPos = room.surfaces({ up: upPos });
    const refNeg = room.surfaces({ up: upNegZero });
    const upTilted: IAutoMovieVector3 = { x: Math.sin(0.4), y: Math.cos(0.4), z: 0 };
    const refTilted = room.surfaces({ up: upTilted, repose: 10 });

    // The prepared reader owns one normal for all shares of its orientation.
    const normals = new Set<IAutoMovieVector3>();
    // Repeated calls with identical up & repose match independent reader bit-for-bit.
    for (const share of shares) {
      const got = room.surface({ up: upPos, share });
      normals.add(got.normal);
      const ref = refPos(share);
      assert.ok(Object.is(got.height, ref.height));
      assert.ok(Object.is(got.normal.x, ref.normal.x));
    }

    assert.equal(normals.size, 1);

    // Signed-zero difference (-0 vs +0) recomputes instead of returning stale +0 normal.
    const negGot = room.surface({ up: upNegZero, share: 0.5 });
    const negRef = refNeg(0.5);
    assert.ok(Object.is(negGot.normal.x, negRef.normal.x));
    assert.ok(Object.is(negGot.height, negRef.height));

    // Mutating the caller's up object in place invalidates the cached orientation.
    const mutableUp: { x: number; y: number; z: number } = { x: upTilted.x, y: upTilted.y, z: upTilted.z };
    const before = room.surface({ up: mutableUp, share: 0.4, repose: 10 });
    assert.ok(Object.is(before.height, refTilted(0.4).height));
    mutableUp.x = 0;
    mutableUp.y = 1;
    mutableUp.z = 0;
    const after = room.surface({ up: mutableUp, share: 0.4, repose: 10 });
    assert.ok(Object.is(after.height, room.surfaces({ up: { x: 0, y: 1, z: 0 }, repose: 10 })(0.4).height));
  });

  test("holds and tilts match independent measureBelow reference across intersecting, full, empty and zero-volume vessels", (): void => {
    const room = fillVessel({ positions, indices });
    // Build raw outward triangles for independent measureBelow oracle.
    const raw: Float64Array = new Float64Array((indices.length / 3) * 9);
    for (let i: number = 0; i < indices.length; ++i) {
      const p: number = indices[i]!;
      raw[3 * i] = positions[3 * p]!;
      raw[3 * i + 1] = positions[3 * p + 1]!;
      raw[3 * i + 2] = positions[3 * p + 2]!;
    }
    const rawSigned: number = measureBelow(raw, [0, 1, 0], 2);
    const signFlip: number = rawSigned >= 0 ? 1 : -1;

    const lip: IAutoMovieVector3 = { x: -0.5, y: 2, z: 0 };
    // Full below lip (minD >= 0), empty above lip (maxD <= 0), and intermediate tilts.
    for (const deg of [0, 15, 45, 75, 90, 120, 165, 180]) {
      const rad: number = (deg * Math.PI) / 180;
      const up: IAutoMovieVector3 = { x: Math.sin(rad), y: Math.cos(rad), z: 0 };
      const got: number = room.holds(up, lip);
      const height: number = up.x * lip.x + up.y * lip.y + up.z * lip.z;
      const refVol: number = signFlip * measureBelow(raw, [up.x, up.y, up.z], height);
      const ref: number = Math.max(0, Math.min(1, refVol / room.volume));
      assert.ok(Math.abs(got - ref) <= 1e-12, `holds mismatch at ${deg} deg: ${got} vs ${ref}`);
    }

    // Strict above-vessel lip returns exact 1; strict below-vessel lip returns exact 0.
    assert.ok(Object.is(room.holds({ x: 0, y: 1, z: 0 }, { x: 0, y: 10, z: 0 }), 1));
    assert.ok(Object.is(room.holds({ x: 0, y: 1, z: 0 }, { x: 0, y: -10, z: 0 }), 0));

    // Tilts table matches direct holds-sampled 5-degree linear interpolation.
    const about: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const tilt = room.tilts(about, lip);
    const table: number[] = Array.from({ length: 37 }, (_, row: number): number => {
      const rad: number = (row * 5 * Math.PI) / 180;
      const sine: number = Math.sin(rad);
      const cosine: number = Math.cos(rad);
      const along: number = about.y * (1 - cosine);
      return room.holds(
        {
          x: about.x * along + sine * about.z,
          y: about.y * along + cosine,
          z: about.z * along - sine * about.x,
        },
        lip,
      );
    });
    for (const share of [0, 0.1, 0.25, 0.5, 0.75, 0.95, 1.2]) {
      const idx: number = table.findIndex((h: number): boolean => h < share);
      const expected: number =
        idx === 0
          ? 0
          : idx < 0
            ? 180
            : 5 * (idx - 1 + (table[idx - 1]! - share) / (table[idx - 1]! - table[idx]!));
      assert.ok(Math.abs(tilt(share) - expected) <= 1e-11, `tilt(${share}): ${tilt(share)} vs ${expected}`);
    }

    // Degenerate zero-volume vessel keeps exact boundary return values.
    const empty = fillVessel({ positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], indices: [0, 1, 2] });
    assert.equal(empty.volume, 0);
    const emptyTilt = empty.tilts(about, lip);
    assert.equal(emptyTilt(0.5), 0);
    assert.equal(emptyTilt(0), 180);
  });

  test("work-count guard: tilts reads about/lip once and skips empty vessels, while varying inputs changes results", (): void => {
    const room = fillVessel({ positions, indices });
    let aboutReads: number = 0;
    let lipReads: number = 0;
    const about: IAutoMovieVector3 = {
      get x(): number {
        ++aboutReads;
        return 0;
      },
      y: 0,
      z: 1,
    };
    const lip: IAutoMovieVector3 = {
      get x(): number {
        ++lipReads;
        return -0.5;
      },
      y: 2,
      z: 0,
    };
    const tilt = room.tilts(about, lip);
    assert.equal(aboutReads, 1);
    assert.equal(lipReads, 1);
    const angleA: number = tilt(0.5);
    assert.ok(angleA > 0 && angleA < 180);

    // Zero-volume vessel skips all row evaluations (0 lip reads).
    const empty = fillVessel({ positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], indices: [0, 1, 2] });
    let emptyLipReads: number = 0;
    const emptyLip: IAutoMovieVector3 = {
      get x(): number {
        ++emptyLipReads;
        return 0;
      },
      y: 1,
      z: 0,
    };
    assert.equal(empty.holds({ x: 0, y: 1, z: 0 }, emptyLip), 0);
    assert.equal(empty.tilts({ x: 0, y: 0, z: 1 }, emptyLip)(0.5), 0);
    assert.equal(emptyLipReads, 0);

    // Positive control: shifting the lip height changes the tilt angle.
    const angleB: number = room.tilts({ x: 0, y: 0, z: 1 }, { x: -0.5, y: 1, z: 0 })(0.5);
    assert.ok(Math.abs(angleA - angleB) > 1);
  });

  test("cutBelow skips triangles wholly above the cut plane with single coordinate reads per vertex", (): void => {
    const raw: Float64Array = new Float64Array((indices.length / 3) * 9);
    for (let i: number = 0; i < indices.length; ++i) {
      const p: number = indices[i]!;
      raw[3 * i] = positions[3 * p]!;
      raw[3 * i + 1] = positions[3 * p + 1]!;
      raw[3 * i + 2] = positions[3 * p + 2]!;
    }
    const ref = cutBelow(raw, [0, 1, 0], 0.5);
    let reads: number = 0;
    const counted = new Proxy(raw, {
      get(target, key): unknown {
        if (typeof key === "string" && Number.isInteger(Number(key))) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const got = cutBelow(counted, [0, 1, 0], 0.5);
    assert.deepEqual(got.walls, ref.walls);
    assert.deepEqual(got.lid, ref.lid);
    // Pre-fix read each triangle's 9 coordinates twice (once per edge corner = 18 reads/triangle = 360 reads).
    // Reading each triangle's 9 coordinates once takes exactly raw.length = 180 reads.
    assert.ok(reads <= raw.length, `expected <= ${raw.length} coordinate reads, got ${reads}`);
  });
});
