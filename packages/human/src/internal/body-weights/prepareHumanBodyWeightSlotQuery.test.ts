import assert from "node:assert/strict";
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import { test } from "vitest";

import type { IHumanTongueLiningQuery } from "../skin-rig/IHumanTongueLiningQuery";
import { prepareHumanTongueLiningQuery } from "../skin-rig/prepareHumanTongueLiningQuery";
import type { IHumanThinPlateSpline } from "../thin-plate-spline/IHumanThinPlateSpline";
import { prepareHumanThinPlateSpline } from "../thin-plate-spline/prepareHumanThinPlateSpline";
import { HUMAN_BODY_WEIGHTS_HM08 } from "./HUMAN_BODY_WEIGHTS_HM08";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";

type SlotQuery = ReturnType<typeof prepareHumanBodyWeightSlotQuery>;

const PALETTE: readonly AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck"];

interface ISheets {
  source: IHumanBodyWeightSource;
  target: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple>;
  reads: { landmarks: number; target: number };
}

/**
 * Two nearby sheets with disjoint slot rows (lower sheet slot 0, upper sheet
 * slot 1), registered by the identity map. Landmark and target lookups
 * count their reads.
 */
function sheets(opposed: boolean, shift: number = 0): ISheets {
  function pack(input: Float32Array | Uint8Array | Uint16Array | Uint32Array): string {
    return Buffer.from(input.buffer, input.byteOffset, input.byteLength).toString("base64");
  }
  const reads: ISheets["reads"] = { landmarks: 0, target: 0 };
  const rest: Record<string, AutoMovieVector3Tuple> = {
    hips: [0, 0, 0], spine: [1, 0, 0], chest: [0, 1, 0], neck: [0, 0, 1],
  };
  const landmarks: Partial<Record<AutoMovieHumanoidBone, AutoMovieVector3Tuple>> = {};
  for (const joint of PALETTE)
    Object.defineProperty(landmarks, joint, {
      enumerable: true,
      get: (): AutoMovieVector3Tuple => {
        ++reads.landmarks;
        return rest[joint]!;
      },
    });
  const source: IHumanBodyWeightSource = {
    palette: [...PALETTE],
    landmarks,
    positions: pack(Float32Array.of(
      0, 0, -0.01, 1, 0, -0.01, 1, 1, -0.01, 0, 1, -0.01,
      0, 0, 0.01, 1, 0, 0.01, 1, 1, 0.01, 0, 1, 0.01,
    )),
    indices: pack(Uint16Array.of(
      0, 1, 2, 0, 2, 3,
      ...(opposed ? [4, 6, 5, 4, 7, 6] : [4, 5, 6, 4, 6, 7]),
    )),
    starts: pack(Uint32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8)),
    slots: pack(Uint8Array.of(0, 0, 0, 0, 1, 1, 1, 1)),
    weights: pack(new Float32Array(8).fill(1)),
  };
  class CountingMap extends Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> {
    public override get(key: AutoMovieSkinJoint): AutoMovieVector3Tuple | undefined {
      ++reads.target;
      return super.get(key);
    }
  }
  const target: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new CountingMap();
  for (const joint of PALETTE) {
    const at: AutoMovieVector3Tuple = rest[joint]!;
    target.set(joint, [at[0], at[1], at[2] + shift]);
  }
  return { source, target, reads };
}

function scratch(): IHumanBodyWeightSlotScratch {
  return {
    values: new Float64Array(PALETTE.length),
    used: new Int32Array(PALETTE.length),
    count: 0,
  };
}

/** The scratch row as a dense slot vector, checking `used` lists each slot once. */
function dense(row: IHumanBodyWeightSlotScratch): number[] {
  const out: number[] = new Array<number>(PALETTE.length).fill(0);
  for (let i: number = 0; i < row.count; ++i) {
    const slot: number = row.used[i]!;
    assert.equal(out[slot], 0);
    out[slot] = row.values[slot]!;
    assert.ok(out[slot]! > 0);
  }
  for (let slot: number = 0; slot < PALETTE.length; ++slot)
    if (out[slot] === 0) assert.equal(row.values[slot], 0);
  return out;
}

test("the production slot query varies continuously across the bisector of two registered sheets", (): void => {
  const { source, target } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2);
  const row: IHumanBodyWeightSlotScratch = scratch();
  for (const z of [-1e-8, 0, 1e-8]) {
    assert.ok(query([0.25, 0.4, z], [0, 0, 1], row));
    // Reflection symmetry gives equal shares on the bisector. A movement of
    // 10 nm over the 20 mm gap must resolve below one part per million.
    const values: number[] = dense(row);
    assert.ok(Math.abs(values[0]! - 0.5) < 1e-6);
    assert.ok(Math.abs(values[1]! - 0.5) < 1e-6);
  }
  assert.equal(query([0.25, 0.4, 0], [0, 0, -1], row), false);
  assert.equal(row.count, 0);
  assert.deepEqual(dense(row), [0, 0, 0, 0]);
  assert.equal(query([0.25, 0.4, 1], [0, 0, 1], row), false);
  assert.equal(row.count, 0);
});

test("the production slot query excludes donors facing the other way and clears the previous row", (): void => {
  const { source, target } = sheets(true);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2);
  const row: IHumanBodyWeightSlotScratch = scratch();
  for (const [z, slot, direction] of [
    [-0.01, 0, 1],
    [0.01, 1, -1],
  ] as const) {
    const point: AutoMovieVector3Tuple = [0.25, 0.4, z];
    assert.ok(query(point, [0, 0, direction], row));
    assert.equal(row.count, 1);
    assert.equal(row.used[0], slot);
    assert.ok(Math.abs(row.values[slot]! - 1) < 1e-12);
    assert.equal(query(point, [0, 0, -direction], row), false);
    assert.deepEqual(dense(row), [0, 0, 0, 0]);
  }
});

test("the production slot query enforces the 5% diagonal and 35 degree trust thresholds", (): void => {
  const { source, target } = sheets(false);
  const diagonal: number = Math.SQRT2;
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, diagonal);
  const row: IHumanBodyWeightSlotScratch = scratch();
  // Upper sheet lies on z = 0.01 with outward normal (0, 0, 1).
  assert.equal(query([0.5, 0.5, 0.01 + 0.0499 * diagonal], [0, 0, 1], row), true);
  assert.ok(row.count > 0);
  assert.equal(query([0.5, 0.5, 0.01 + 0.0501 * diagonal], [0, 0, 1], row), false);
  assert.equal(row.count, 0);
  const inside: number = (34.9 * Math.PI) / 180;
  const outside: number = (35.1 * Math.PI) / 180;
  assert.equal(query([0.5, 0.5, 0.01], [Math.sin(inside), 0, Math.cos(inside)], row), true);
  assert.ok(row.count > 0);
  assert.equal(query([0.5, 0.5, 0.01], [Math.sin(outside), 0, Math.cos(outside)], row), false);
  assert.equal(row.count, 0);
});

test("an excluded slot drops only its own donors without renormalizing the rest", (): void => {
  const { source, target } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2, 1);
  const row: IHumanBodyWeightSlotScratch = scratch();
  assert.ok(query([0.25, 0.4, 0], [0, 0, 1], row));
  const values: number[] = dense(row);
  assert.equal(row.count, 1);
  assert.equal(values[1], 0);
  assert.ok(Math.abs(values[0]! - 0.5) < 1e-6);
});

test("the slot query reads registration landmarks once in preparation and never per query", (): void => {
  const { source, target, reads } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2);
  // One landmark and one target lookup per palette joint.
  assert.equal(reads.landmarks, PALETTE.length);
  assert.equal(reads.target, PALETTE.length);
  const points: AutoMovieVector3Tuple[] = [
    [0.25, 0.4, 0], [0.5, 0.5, 0.05], [0.75, 0.1, -0.02], [0.1, 0.9, 0.01],
  ];
  const row: IHumanBodyWeightSlotScratch = scratch();
  const first: number[][] = [];
  for (const point of points) {
    query(point, [0, 0, 1], row);
    first.push(dense(row));
  }
  // Repeated, reversed and interleaved queries read nothing and agree.
  for (let pass: number = 0; pass < 3; ++pass)
    for (let k: number = points.length - 1; k >= 0; --k) {
      const index: number = pass === 1 ? (k * 3) % points.length : k;
      query(points[index]!, [0, 0, 1], row);
      assert.deepEqual(dense(row), first[index]);
    }
  assert.equal(reads.landmarks, PALETTE.length);
  assert.equal(reads.target, PALETTE.length);
});

test("the slot query snapshots its registration against later target edits", (): void => {
  const { source, target } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2);
  const row: IHumanBodyWeightSlotScratch = scratch();
  assert.ok(query([0.25, 0.4, 0], [0, 0, 1], row));
  const before: number[] = dense(row);
  // Lift every target 10 units, both in place and by replacement.
  for (const joint of PALETTE) {
    const at: AutoMovieVector3Tuple = target.get(joint)!;
    at[2] += 10;
    target.set(joint, [at[0], at[1], at[2]]);
  }
  assert.ok(query([0.25, 0.4, 0], [0, 0, 1], row));
  assert.deepEqual(dense(row), before);
  // Positive control: a fresh preparation sees the lifted sheets.
  const lifted: SlotQuery = prepareHumanBodyWeightSlotQuery(source, target, Math.SQRT2);
  assert.equal(lifted([0.25, 0.4, 0], [0, 0, 1], row), false);
  assert.ok(lifted([0.25, 0.4, 10], [0, 0, 1], row));
  assert.deepEqual(dense(row), before);
  const shifted: ISheets = sheets(false, 10);
  const control: SlotQuery = prepareHumanBodyWeightSlotQuery(shifted.source, shifted.target, Math.SQRT2);
  assert.ok(control([0.25, 0.4, 10], [0, 0, 1], row));
  assert.deepEqual(dense(row), before);
});

test("the donor signed mesh cached on rest topology answers as a fresh build on the warped donor", (): void => {
  // The slot query refits a topology and BVH built on the donor's rest
  // positions. A fresh build on the warped positions is the reference:
  // nearest distances and pseudonormals decide trust, so they must agree
  // exactly under a non-affine registration.
  const source: IHumanBodyWeightSource = HUMAN_BODY_WEIGHTS_HM08;
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const bone of source.palette) {
    const at: AutoMovieVector3Tuple | undefined = source.landmarks[bone];
    if (at === undefined) continue;
    from.push(at);
    to.push([
      at[0] + 0.02 * Math.sin(7 * at[1]),
      1.03 * at[1] + 0.01 * Math.cos(5 * at[2]),
      at[2] + 0.015 * Math.sin(3 * at[0]),
    ]);
  }
  const spline: IHumanThinPlateSpline = prepareHumanThinPlateSpline(from, to);
  const { positions: rest, indices } = decodeHumanBodyWeightSource(source);
  const warped: Float64Array = new Float64Array(rest.length);
  const mapped: number[] = [];
  for (let i: number = 0; i < rest.length; i += 3) {
    spline.map([rest[i]!, rest[i + 1]!, rest[i + 2]!], mapped);
    warped[i] = mapped[0]!;
    warped[i + 1] = mapped[1]!;
    warped[i + 2] = mapped[2]!;
  }
  const cached: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(
    warped,
    indices,
    { key: {}, restPositions: rest },
  );
  const fresh: IHumanTongueLiningQuery = prepareHumanTongueLiningQuery(warped, indices);
  const limit: number = 0.05;
  const a: Float64Array = new Float64Array(3);
  const b: Float64Array = new Float64Array(3);
  const directions: readonly AutoMovieVector3Tuple[] = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
  ];
  let checked: number = 0;
  const mismatches: string[] = [];
  function compare(x: number, y: number, z: number): void {
    a.fill(0);
    b.fill(0);
    const da: number = cached.queryWithin(x, y, z, limit, a);
    const db: number = fresh.queryWithin(x, y, z, limit, b);
    ++checked;
    if (!Object.is(da, db) || !Object.is(a[0], b[0]) || !Object.is(a[1], b[1]) || !Object.is(a[2], b[2]))
      if (mismatches.length < 8)
        mismatches.push(JSON.stringify({ point: [x, y, z], cached: [da, ...a], fresh: [db, ...b] }));
      else mismatches.push("");
  }
  // Points off vertices, edge midpoints and centroids, where several
  // triangles tie for the nearest feature.
  for (let t: number = 0; t + 2 < indices.length; t += 3) {
    const i0: number = 3 * indices[t]!;
    const i1: number = 3 * indices[t + 1]!;
    const i2: number = 3 * indices[t + 2]!;
    const d: AutoMovieVector3Tuple = directions[(t / 3) % directions.length]!;
    const step: number = 0.004 + 0.002 * ((t / 3) % 5);
    for (const [u, v, w] of [[1, 0, 0], [0.5, 0.5, 0], [1 / 3, 1 / 3, 1 / 3]] as const) {
      const x: number = u * warped[i0]! + v * warped[i1]! + w * warped[i2]!;
      const y: number = u * warped[i0 + 1]! + v * warped[i1 + 1]! + w * warped[i2 + 1]!;
      const z: number = u * warped[i0 + 2]! + v * warped[i1 + 2]! + w * warped[i2 + 2]!;
      compare(x + step * d[0], y + step * d[1], z + step * d[2]);
    }
  }
  assert.ok(checked > 0);
  assert.deepEqual(
    { mismatches: mismatches.length, first: mismatches.slice(0, 8) },
    { mismatches: 0, first: [] },
    `${mismatches.length} of ${checked} queries differ`,
  );
});