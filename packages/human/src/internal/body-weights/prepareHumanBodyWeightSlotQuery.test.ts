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
import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightSlotScratch } from "./IHumanBodyWeightSlotScratch";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";
import { prepareHumanBodyWeightSlotQuery } from "./prepareHumanBodyWeightSlotQuery";
import { registerHumanBodyTemplate } from "./registerHumanBodyTemplate";

type SlotQuery = ReturnType<typeof prepareHumanBodyWeightSlotQuery>;

const PALETTE: readonly AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck"];

/** 0.05 of the sheets' unit diagonal, the source's share of the skin's. */
const LIMIT: number = 0.05 * Math.SQRT2;

interface ISurface {
  source: IHumanBodyWeightSource;
  target: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple>;
  reads: { landmarks: number; target: number };
}

/**
 * Two unit squares at z = -0.01 and 0.01 over slot 0 and slot 1. The upper
 * one turns its back to the lower when opposed.
 */
function sheets(opposed: boolean, shift: number = 0): ISurface {
  return register(
    [
      0, 0, -0.01, 1, 0, -0.01, 1, 1, -0.01, 0, 1, -0.01,
      0, 0, 0.01, 1, 0, 0.01, 1, 1, 0.01, 0, 1, 0.01,
    ],
    [0, 1, 2, 0, 2, 3, ...(opposed ? [4, 6, 5, 4, 7, 6] : [4, 5, 6, 4, 6, 7])],
    [0, 0, 0, 0, 1, 1, 1, 1],
    shift,
  );
}

/**
 * A surface whose vertices each carry one slot, registered by a shift along z.
 * Landmark and target lookups count their reads.
 */
function register(
  positions: readonly number[],
  indices: readonly number[],
  slots: readonly number[],
  shift: number = 0,
): ISurface {
  function pack(input: Float32Array | Uint8Array | Uint16Array | Uint32Array): string {
    return Buffer.from(input.buffer, input.byteOffset, input.byteLength).toString("base64");
  }
  const reads: ISurface["reads"] = { landmarks: 0, target: 0 };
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
    joints: PALETTE.map(
      (carrier: AutoMovieHumanoidBone): IHumanBodyWeightSource.IJoint => ({
        carrier,
        parent: -1,
        position: rest[carrier]!,
        rotation: [0, 0, 0, 1],
      }),
    ),
    landmarks,
    positions: pack(Float32Array.from(positions)),
    indices: pack(Uint16Array.from(indices)),
    starts: pack(Uint32Array.from(
      { length: slots.length + 1 },
      (_: unknown, v: number): number => v,
    )),
    slots: pack(Uint8Array.from(slots)),
    weights: pack(new Float32Array(slots.length).fill(1)),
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

/** Assert a dense row to the round-off of one interpolation on unit weights. */
function assertRow(row: IHumanBodyWeightSlotScratch, expected: readonly number[]): void {
  dense(row).forEach((weight: number, slot: number): void =>
    assert.ok(
      Math.abs(weight - expected[slot]!) < 1e-12,
      `Slot ${slot} has ${weight}, expected ${expected[slot]}`,
    ),
  );
}

test("a match takes the barycentric mean of its triangle's three corners", (): void => {
  const { source, target } = register(
    [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    [0, 1, 2, 0, 2, 3],
    [0, 1, 2, 3],
  );
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  const row: IHumanBodyWeightSlotScratch = scratch();
  // (x, y) with x < y lies on corners 0, 2 and 3 with shares 1 - y, x, y - x.
  assert.ok(query([0.25, 0.4, 0.03], [0, 0, 1], row));
  assertRow(row, [0.6, 0, 0.25, 0.15]);
  // With x > y it lies on corners 0, 1 and 2 with shares 1 - x, x - y, y.
  assert.ok(query([0.75, 0.2, -0.03], [0, 0, 1], row));
  assertRow(row, [0.25, 0.55, 0.2, 0]);
  // Beside the border the closest point lies on the edge, and past a corner
  // on the corner.
  assert.ok(query([-0.02, 0.4, 0], [0, 0, 1], row));
  assertRow(row, [0.6, 0, 0, 0.4]);
  assert.ok(query([1.02, -0.02, 0], [0, 0, 1], row));
  assertRow(row, [0, 1, 0, 0]);
});

test("a match belongs to the closest of two nearby sheets alone", (): void => {
  const { source, target } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  const row: IHumanBodyWeightSlotScratch = scratch();
  assert.ok(query([0.25, 0.4, -1e-6], [0, 0, 1], row));
  assertRow(row, [1, 0, 0, 0]);
  assert.ok(query([0.25, 0.4, 1e-6], [0, 0, 1], row));
  assertRow(row, [0, 1, 0, 0]);
  assert.equal(query([0.25, 0.4, 0], [0, 0, -1], row), false);
  assert.equal(row.count, 0);
  assert.deepEqual(dense(row), [0, 0, 0, 0]);
  assert.equal(query([0.25, 0.4, 1], [0, 0, 1], row), false);
  assert.equal(row.count, 0);
});

test("the angle is measured to the normal interpolated from the corners", (): void => {
  // Two congruent wings fall 45 degrees from a ridge on x = 0, so the ridge
  // normals point up. At half way down a wing the interpolated normal lies
  // between the ridge's and the wing's own.
  const { source, target } = register(
    [0, 0, 0, 0, 1, 0, -1, 0.5, -1, 1, 0.5, -1],
    [0, 3, 1, 0, 1, 2],
    [0, 1, 2, 3],
  );
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  const row: IHumanBodyWeightSlotScratch = scratch();
  const wing: AutoMovieVector3Tuple = [Math.SQRT1_2, 0, Math.SQRT1_2];
  assert.ok(query([0.001, 0.5, -0.001], [0, 0, 1], row));
  assert.equal(query([0.001, 0.5, -0.001], wing, row), false);
  assert.ok(query([0.999, 0.5, -0.999], wing, row));
  assert.equal(query([0.999, 0.5, -0.999], [0, 0, 1], row), false);
  // The mean of the ridge's and the wing's normal turns 22.5 degrees.
  const turn = (degrees: number): AutoMovieVector3Tuple => [
    Math.sin((degrees * Math.PI) / 180), 0, Math.cos((degrees * Math.PI) / 180),
  ];
  assert.ok(query([0.5, 0.5, -0.5], turn(22.5 + 34.9), row));
  assert.equal(query([0.5, 0.5, -0.5], turn(22.5 + 35.1), row), false);
});

test("the slot query excludes a surface facing the other way and clears the previous row", (): void => {
  const { source, target } = sheets(true);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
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

test("the slot query enforces the distance limit and the 35 degree threshold", (): void => {
  const { source, target } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  const row: IHumanBodyWeightSlotScratch = scratch();
  // Upper sheet lies on z = 0.01 with outward normal (0, 0, 1).
  assert.equal(query([0.5, 0.5, 0.01 + 0.998 * LIMIT], [0, 0, 1], row), true);
  assert.ok(row.count > 0);
  assert.equal(query([0.5, 0.5, 0.01 + 1.002 * LIMIT], [0, 0, 1], row), false);
  assert.equal(row.count, 0);
  const inside: number = (34.9 * Math.PI) / 180;
  const outside: number = (35.1 * Math.PI) / 180;
  assert.equal(query([0.5, 0.5, 0.01], [Math.sin(inside), 0, Math.cos(inside)], row), true);
  assert.ok(row.count > 0);
  assert.equal(query([0.5, 0.5, 0.01], [Math.sin(outside), 0, Math.cos(outside)], row), false);
  assert.equal(row.count, 0);
});

test("the slot query reads registration landmarks once in preparation and never per query", (): void => {
  const { source, target, reads } = sheets(false);
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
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
  const query: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  const row: IHumanBodyWeightSlotScratch = scratch();
  assert.ok(query([0.25, 0.4, 0.005], [0, 0, 1], row));
  const before: number[] = dense(row);
  // Lift every target 10 units, both in place and by replacement.
  for (const joint of PALETTE) {
    const at: AutoMovieVector3Tuple = target.get(joint)!;
    at[2] += 10;
    target.set(joint, [at[0], at[1], at[2]]);
  }
  assert.ok(query([0.25, 0.4, 0.005], [0, 0, 1], row));
  assert.deepEqual(dense(row), before);
  // Positive control: a fresh preparation sees the lifted sheets.
  const lifted: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(source, target), LIMIT);
  assert.equal(lifted([0.25, 0.4, 0.005], [0, 0, 1], row), false);
  assert.ok(lifted([0.25, 0.4, 10.005], [0, 0, 1], row));
  assertRow(row, before);
  const shifted: ISurface = sheets(false, 10);
  const control: SlotQuery = prepareHumanBodyWeightSlotQuery(registerHumanBodyTemplate(shifted.source, shifted.target), LIMIT);
  assert.ok(control([0.25, 0.4, 10.005], [0, 0, 1], row));
  assertRow(row, before);
});

test("the donor signed mesh cached on rest topology answers as a fresh build on the warped donor", (): void => {
  // The slot query refits a topology and BVH built on the donor's rest
  // positions. A fresh build on the warped positions is the reference:
  // nearest distances and pseudonormals decide trust, so they must agree
  // exactly under a non-affine registration.
  const source: IHumanBodyWeightSource = HUMAN_BODY_WEIGHTS_SOMA;
  const from: AutoMovieVector3Tuple[] = [];
  const to: AutoMovieVector3Tuple[] = [];
  for (const at of Object.values(source.landmarks)) {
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