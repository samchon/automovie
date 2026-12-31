import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { atanBinary64 } from "../binary64/binary64Operations";
import { cutBelow } from "./cutBelow";
import { fillVessel } from "./fillVessel";
import { measureBelow } from "./measureBelow";

describe("fillVessel.surfaces", (): void => {
  test("each tilt lies within a third of a degree of the first loss even if capacity recovers", () => {
    const about = { x: 0, y: 0, z: 1 };
    const near = (actual: number, tangent: number, degrees: number): void => {
      const exact: number = atanBinary64(tangent) * 180 / Math.PI;
      assert.ok(Math.abs(actual - exact) <= degrees, `${actual} is not ${exact}`);
    };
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
    // From a lip 1.5 above the rim the far upper corner is the first one to pass the plane.
    near(room.tilts(about, { x: 0, y: 2.5, z: 0 })(1), 1.5, 0.3125);
    // At 90 degrees plus b the room holds 0.25 * (1 - tan(b)), and at 180 degrees it holds 0.25 again.
    const tilt = room.tilts(about, { x: 0.25, y: 0.75, z: 0 });
    const crossed: number = tilt(0.2);
    near(crossed - 90, 0.2, 0.001);
    assert.equal(tilt(0), 180);
    assert.equal(tilt(1), 0);
    assert.equal(tilt(0.2), crossed);
    // Below the full depth a box of width w holds 1 - w * tan(a) / 2.
    const lip = { x: 0, y: 1, z: 0 };
    near(room.tilts(about, lip)(2 / 3), 2 / 3, 0.001);
    // Half of a box is left when the plane reaches its far lower corner, from where on it loses more slowly.
    near(box(64).tilts(about, lip)(0.5), 1 / 64, 0.001);
  });

  test("a loss that is made good within five degrees is found, and a share that is only just held is not lost", () => {
    // Seen from the lip, the first block passes below the level plane where the second has not yet come up to it.
    const blocks = [
      { x: [7.4, 7.5], y: [-6.6, -6.5] },
      { x: [-7.2, -7.1], y: [6.7, 6.8] },
      { x: [-0.1, 0.1], y: [-5.1, -5] },
    ] as const;
    const outward = [
      0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
      2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
    ];
    const room = AutoMovieGeometryVesselContents.prepare({
      positions: blocks.flatMap(({ x, y }) => Array.from({ length: 8 }, (_, i) => [x[i & 1]!, y[(i >> 1) & 1]!, i & 4 ? 0.1 : 0]).flat()),
      indices: blocks.flatMap((_, block) => outward.map((corner) => 8 * block + corner)),
    });
    const lip = { x: 0, y: 0, z: 0 };
    const up = (degrees: number) => ({ x: Math.sin(degrees * Math.PI / 180), y: Math.cos(degrees * Math.PI / 180), z: 0 });
    // Both ends of the row from 40 to 45 degrees hold three quarters, and its middle holds a half.
    for (const [degrees, share] of [[40, 0.75], [42.5, 0.5], [45, 0.75]] as const)
      assert.ok(Math.abs(room.holds(up(degrees), lip) - share) < 1e-12);
    const tilt = room.tilts({ x: 0, y: 0, z: 1 }, lip);
    const first: number = atanBinary64(6.5 / 7.5) * 180 / Math.PI;
    assert.ok(Math.abs(tilt(0.75) - first) <= 0.3125, `${tilt(0.75)}`);
    // The middle of the third block passes the plane at 90 degrees, when only half of it and the second block are held.
    assert.ok(Math.abs(tilt(0.5) - 90) <= 0.3125, `${tilt(0.5)}`);
  });

  test("a small rest that runs out wholly is told although the vessel takes as much in again", () => {
    // Up to 27 degrees the first block runs out. The second is all that is left, and the third comes up after it.
    const blocks = [
      { x: [4, 6], y: [-2, -1], z: 2 },
      { x: [7.4, 7.5], y: [-6.6, -6.5], z: 0.1 },
      { x: [-7.2, -7.1], y: [6.7, 6.8], z: 0.1 },
    ] as const;
    const outward = [
      0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
      2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
    ];
    const room = AutoMovieGeometryVesselContents.prepare({
      positions: blocks.flatMap(({ x, y, z }) => Array.from({ length: 8 }, (_, i) => [x[i & 1]!, y[(i >> 1) & 1]!, i & 4 ? z : 0]).flat()),
      indices: blocks.flatMap((_, block) => outward.map((corner) => 8 * block + corner)),
    });
    const small: number = 0.001 / 4.002;
    assert.ok(small < 1 / 1024);
    const lip = { x: 0, y: 0, z: 0 };
    for (const [degrees, share] of [[30, small], [40, small], [42.3, 0], [45, small]] as const) {
      const rad: number = degrees * Math.PI / 180;
      assert.ok(Math.abs(room.holds({ x: Math.sin(rad), y: Math.cos(rad), z: 0 }, lip) - share) < 1e-9);
    }
    // Half of a block is held when its middle passes the plane.
    const lost: number = atanBinary64(6.55 / 7.45) * 180 / Math.PI;
    const tilt: number = room.tilts({ x: 0, y: 0, z: 1 }, lip)(small / 2);
    assert.ok(Math.abs(tilt - lost) <= 0.3125, `${tilt} is not ${lost}`);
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

    // A dense scan turns the triangles themselves about the axis and measures what is below the turned lip.
    const about: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const every: number = 1 / 16;
    for (const axis of [about, { x: 0.36, y: 0.48, z: 0.8 }]) {
      const turnedHeight = (degrees: number, x: number, y: number, z: number): number => {
        const rad: number = (degrees * Math.PI) / 180;
        // Only the height of a turned point counts, by the formula of Rodrigues.
        return y * Math.cos(rad) + (axis.z * x - axis.x * z) * Math.sin(rad) +
          axis.y * (axis.x * x + axis.y * y + axis.z * z) * (1 - Math.cos(rad));
      };
      const held: number[] = Array.from({ length: 180 / every + 1 }, (_, step: number): number => {
        const heightOf = (x: number, y: number, z: number): number => turnedHeight(step * every, x, y, z);
        const normal: readonly number[] = [heightOf(1, 0, 0), heightOf(0, 1, 0), heightOf(0, 0, 1)];
        return signFlip * measureBelow(raw, normal, heightOf(lip.x, lip.y, lip.z)) / room.volume;
      });
      const tilt = room.tilts(axis, lip);
      const firstBelow = (share: number): number => {
        const step: number = held.findIndex((value: number): boolean => value < share);
        return step < 0 ? 180 : step * every;
      };
      for (const share of [0.1, 0.25, 0.5, 0.75, 0.95]) {
        const answer: number = tilt(share);
        // Any loss can end the search, and one deeper than 1/1024 of the share has to.
        assert.ok(answer >= firstBelow(share - 1e-12) - every - 0.3125, `tilt(${share}): ${answer}`);
        assert.ok(answer <= firstBelow(share - share / 1024 - 1e-12) + 0.3125, `tilt(${share}): ${answer}`);
      }
      assert.equal(tilt(0), 180);
      assert.equal(tilt(1.2), 0);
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

  /**
   * A square cup whose half width grows from 1 to 2 over a height of 1, so it holds `4 * ((1 + h)^3 - 1) / 3`
   * below `h`. Its floor has `2 * n * n` triangles, or rises by `lean` toward +X inside the same walls.
   */
  const cupOf = (n: number, lean: number = 0) => {
    const far: number = 1 + lean;
    const vertices: number[] = [
      -1, 0, -1, far, lean, -far, far, lean, far, -1, 0, 1,
      -2, 1, -2, 2, 1, -2, 2, 1, 2, -2, 1, 2,
    ];
    const faces: number[] = [
      0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0,
      4, 7, 6, 4, 6, 5,
    ];
    if (n === 1) faces.push(0, 1, 2, 0, 2, 3);
    else {
      for (let z: number = 0; z <= n; ++z)
        for (let x: number = 0; x <= n; ++x) vertices.push((2 * x) / n - 1, 0, (2 * z) / n - 1);
      for (let z: number = 0; z < n; ++z)
        for (let x: number = 0; x < n; ++x) {
          const a: number = 8 + z * (n + 1) + x;
          faces.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
        }
    }
    return { positions: vertices, indices: faces };
  };

  /** Turn a cup about Z and then X, and give what is up in it. */
  const turnedCup = (n: number) => {
    const turn = (x: number, y: number, z: number): [number, number, number] => {
      const across: number = Math.sin(0.7) * x + Math.cos(0.7) * y;
      return [
        Math.cos(0.7) * x - Math.sin(0.7) * y,
        Math.cos(0.4) * across - Math.sin(0.4) * z,
        Math.sin(0.4) * across + Math.cos(0.4) * z,
      ];
    };
    const { positions: source, indices: faces } = cupOf(n);
    const turned: number[] = [];
    for (let i: number = 0; i < source.length; i += 3) turned.push(...turn(source[i]!, source[i + 1]!, source[i + 2]!));
    const [x, y, z] = turn(0, 1, 0);
    return { room: fillVessel({ positions: turned, indices: faces }), up: { x, y, z } };
  };

  test("a widening cup that a rotation turned upright fills to its closed volume, also over a floor of many triangles", (): void => {
    for (const n of [1, 8, 16]) {
      const { room, up } = turnedCup(n);
      assert.ok(Math.abs(room.volume - 28 / 3) < 1e-12);
      const read = room.surfaces({ up });
      for (const share of [0.001, 0.05, 0.25, 0.5, 0.75, 0.99]) {
        // The volume may miss by 2^-30 of the room, over a surface of at least 4 square metres.
        const exact: number = Math.cbrt(1 + 7 * share) - 1;
        assert.ok(Math.abs(read(share).height - exact) <= 1e-8, `${n}, ${share}: ${read(share).height} is not ${exact}`);
      }
    }
  });

  test("a floor whose corners the sweep takes for one level still fills to its closed volume", (): void => {
    // The floor lies on the side of a wedge of two square metres times its rise.
    const lean: number = 2 ** -18;
    const wedge: number = 2 * lean;
    const read = fillVessel(cupOf(1, lean)).surfaces({ up: { x: 0, y: 1, z: 0 } });
    for (const share of [0.25, 0.75]) {
      const { height } = read(share);
      const exact: number = Math.cbrt(1 + 0.75 * (wedge + share * (28 / 3 - wedge))) - 1;
      assert.ok(Math.abs(height - exact) <= 1e-8, `${height} is not ${exact}`);
    }
  });

  test("a cut closes a room around a pillar and two separate rooms with lids of their own area", (): void => {
    /** Volume within triangles, and their area seen from above, which every one has to face. */
    const measure = (triangles: Float64Array): { readonly volume: number; readonly area: number; readonly level: boolean } => {
      let volume: number = 0;
      let area: number = 0;
      let level: boolean = true;
      for (let i: number = 0; i < triangles.length; i += 9) {
        const corner = (at: number) => ({ x: triangles[i + at]!, y: triangles[i + at + 1]!, z: triangles[i + at + 2]! });
        const a = corner(0);
        const b = corner(3);
        const c = corner(6);
        volume += (a.x * (b.y * c.z - b.z * c.y) + a.y * (b.z * c.x - b.x * c.z) + a.z * (b.x * c.y - b.y * c.x)) / 6;
        const seen: number = ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)) / 2;
        area += seen;
        level &&= seen > 0;
      }
      return { volume, area, level };
    };
    const ring = (low: number, high: number, y: number): number[] => [low, y, low, high, y, low, high, y, high, low, y, high];
    const walls: number[] = [];
    for (let i: number = 0; i < 4; ++i) {
      const j: number = (i + 1) % 4;
      walls.push(
        i, 8 + i, 8 + j, i, 8 + j, j,
        4 + i, 12 + j, 12 + i, 4 + i, 4 + j, 12 + j,
        i, j, 4 + j, i, 4 + j, 4 + i,
        8 + i, 12 + j, 8 + j, 8 + i, 12 + i, 12 + j,
      );
    }
    const box = (low: number, high: number): number[] => [...ring(low, high, 0), ...ring(low, high, 2)];
    const boxed: readonly number[] = [0, 1, 2, 0, 2, 3, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0, 4, 7, 6, 4, 6, 5];
    const rooms = [
      // A pillar of 2 by 2 stands in a room of 4 by 4.
      { positions: [...ring(0, 4, 0), ...ring(1, 3, 0), ...ring(0, 4, 2), ...ring(1, 3, 2)], indices: walls, area: 12 },
      { positions: [...box(0, 1), ...box(5, 7)], indices: [...boxed, ...boxed.map((corner) => corner + 8)], area: 5 },
    ];
    for (const { area, ...source } of rooms) {
      const room = fillVessel(source);
      assert.ok(Math.abs(room.volume - 2 * area) < 1e-12);
      const plane = room.surface({ share: 0.375, up: { x: 0, y: 1, z: 0 } });
      assert.ok(Math.abs(plane.height - 0.75) < 1e-8);
      const cut = room.cut(plane);
      const lid = measure(cut.lid);
      assert.ok(lid.level);
      assert.ok(Math.abs(lid.area - area) < 1e-12, `${lid.area}`);
      assert.ok(Math.abs(measure(cut.walls).volume + lid.volume - 0.75 * area) < 1e-6);
    }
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
