import type { IAutoMovieSkinRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createHumanHingeRig } from "../test/skin-rig/createHumanHingeRig";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import { createHumanContactBakeEvaluator } from "./createHumanContactBakeEvaluator";

const upper: string = "leftUpperArm";
const lower: string = "leftLowerArm";
const tip: string = "leftHand";

function hinge(extra: number, coupled: boolean = false): IHumanContactBakeContext {
  const base: IAutoMovieSkinRig = createHumanHingeRig(upper, { x: 1, y: 0, z: 0 }, [
    { link: lower, parent: upper, at: { x: 0, y: 0.05, z: 0 }, most: 130 },
    { link: tip, parent: lower, at: { x: 0, y: 0.005, z: 0 }, most: 30 },
  ]);
  const rig: IAutoMovieSkinRig = coupled ? {
    ...base,
    rig: {
      ...base.rig,
      couplings: [{
        type: "table", id: "late", leader: { of: lower, axis: "flexion" },
        follower: { of: tip, axis: "flexion" },
        rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 0 }, { leader: 130, follower: 30 }],
      }],
    },
  } : base;
  const positions: number[] = [];
  const vertexRegions: number[] = [];
  const boneIndices: number[] = [];
  const weights: number[] = [];
  for (const region of [0, 1]) {
    for (const d of [0.002, 0.004, 0.008, 0.02]) {
      for (const x of [-0.002, 0, 0.002]) {
        positions.push(x, 0.05 + (region ? d : -d), 0.009);
        vertexRegions.push(region);
        boneIndices.push(region === 1 && d > 0.005 ? 2 : region, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
  }
  // Extra points on the far side of the upper arm do not enter the contact.
  for (let i: number = 0; i < extra; ++i) {
    positions.push(0, 0.01 + i * 0.001, -0.009);
    vertexRegions.push(0);
    boneIndices.push(0, 0, 0, 0);
    weights.push(1, 0, 0, 0);
  }
  return {
    rig, positions, vertexRegions, normals: null, indices: null, clearance: 0.0001,
    carriers: [upper, lower],
    skin: { joints: [upper, lower, tip], method: "dual-quaternion", boneIndices, weights },
    jobs: [
      { bone: lower, pair: [1, 0], rest: 0, range: [0, 130] },
      { bone: lower, pair: [1, 0], rest: 0, range: [0, 90] },
    ],
  };
}

test("a larger second limb preserves both sets of contact shifts on the first bend", (): void => {
  const reference = createHumanContactBakeEvaluator(hinge(0))(0, 110);
  assert.ok(reference.vertices.some((v) => v >= 12));
  assert.ok(reference.vertices.some((v) => v < 12));
  for (const extra of [1, 8]) {
    const sample = createHumanContactBakeEvaluator(hinge(extra));
    const first = sample(0, 110);
    assert.deepEqual(first, reference);
    assert.deepEqual(sample(1, 0), { vertices: new Int32Array(), shifts: new Float64Array() });
    sample(1, 75);
    assert.deepEqual(sample(0, 110), reference);
    assert.deepEqual(first, reference);
  }
});

test.each([4, 8])("shares the contact region index across %i bends and both ranges", (count): void => {
  let reads: number = 0;
  const input = hinge(0);
  const vertexRegions = new Proxy(input.vertexRegions, {
    get(rows, key) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(rows, key);
    },
  });
  const context = { ...input, vertexRegions };
  const angles = [90, 70, 0, 85];
  const expected = Array.from({ length: count }, (_, i) =>
    createHumanContactBakeEvaluator(context)(i % 2, angles[i % angles.length]!));
  const bound: number = input.vertexRegions.length;
  assert.ok(reads > bound);
  reads = 0;
  const sample = createHumanContactBakeEvaluator(context);
  assert.equal(reads, 0);
  sample(0, 0);
  assert.equal(reads, 0);
  for (let i: number = 0; i < count; ++i)
    assert.deepEqual(sample(i % 2, angles[i % angles.length]!), expected[i]);
  assert.ok(reads <= bound);
});

test("a pure hinge agrees with a declared coupling while its follower stays still", (): void => {
  const pure = createHumanContactBakeEvaluator(hinge(0));
  const full = createHumanContactBakeEvaluator(hinge(0, true));
  const active = full(0, 125);
  assert.notDeepEqual(active, pure(0, 125));
  for (const [job, angle] of [[1, 90], [0, 70], [0, 0], [1, 80], [0, 90]] as const) {
    const result = pure(job, angle);
    const reference = full(job, angle);
    assert.deepEqual(result.vertices, reference.vertices);
    if (angle > 0) assert.ok(result.vertices.length > 0);
    assert.equal(result.shifts.length, reference.shifts.length);
    for (const [i, shift] of result.shifts.entries())
      assert.ok(Math.abs(shift - reference.shifts[i]!) < 1e-12);
  }
  assert.deepEqual(full(0, 125), active);
});
