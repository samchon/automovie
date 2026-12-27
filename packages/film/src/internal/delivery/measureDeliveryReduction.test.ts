import assert from "node:assert/strict";
import { test } from "vitest";

import type { IDeliveryReduction } from "./IDeliveryReduction";
import { measureDeliveryReduction } from "./measureDeliveryReduction";

test("keeps the earliest witness across zero, tied, subnormal and large skin residuals", (): void => {
  // The last two vertices transfer half their weight to the translated joint.
  // The first is unchanged. Both transforms use identity inverse binds.
  const identity: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const points: number[] = [0, 0, 0, 0, 1, 0, 0, 0, 1];
  const study: IDeliveryReduction = {
    source: {
      joints: ["hips", "spine"],
      weights: [1, 0, 0, 0, 0.75, 0.25, 0, 0, 0.75, 0.25, 0, 0],
      boneIndices: [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    },
    node: 0,
    inverse: Float32Array.from([...identity, ...identity]),
    joints: [0, 1],
    differences: Float64Array.of(0, 0, 0, 0, -0.5, 0.5, 0, 0, -0.5, 0.5, 0, 0),
    positions: Float32Array.from(points),
    vertices: Int32Array.of(1, 2),
    changes: Float64Array.of(1, 1),
    radius: 1,
    palette: new Float64Array(24),
    evidence: [],
  };
  const moving: number[] = identity.slice();
  const scratch: Float64Array = new Float64Array(0);
  function sample(label: string, translation: number): void {
    moving[12] = translation;
    measureDeliveryReduction(study, [identity, moving], undefined, [label], scratch);
  }
  sample("bind", -0);
  sample("hold", 0);
  assert.equal(study.evidence[0]!.maximum, 0);
  assert.deepEqual(study.evidence[0]!.witness, ["bind", "vertex", "0"]);
  sample("small", 2 * Number.MIN_VALUE);
  assert.equal(study.evidence[0]!.maximum, Number.MIN_VALUE);
  assert.deepEqual(study.evidence[0]!.witness, ["small", "vertex", "1"]);
  sample("large", 2 ** 1023);
  sample("reverse", -(2 ** 1023));
  assert.equal(study.evidence[0]!.maximum, 2 ** 1022);
  assert.deepEqual(study.evidence[0]!.witness, ["large", "vertex", "1"]);
  sample("overflow", Infinity);
  assert.equal(study.evidence[0]!.maximum, Infinity);
  assert.deepEqual(study.evidence[0]!.witness, ["overflow", "vertex", "1"]);
});

test("reads no place of a vertex whose changed weights cannot move it as far as another", (): void => {
  // Joint 1 stands 2 m from its bind. The first vertex loses a quarter to it and moves half a
  // metre. The second loses a thousandth, less than 5 mm at a radius of 0.1 m.
  const identity: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  let reads: number = 0;
  const positions: Float32Array = new Proxy(Float32Array.of(0, 0.1, 0, 0, 0, 0.1), {
    get(target: Float32Array, key: string | symbol): unknown {
      if (key === "3") ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const study: IDeliveryReduction = {
    source: { joints: ["hips", "spine"], weights: [0.75, 0.25, 0, 0, 0.999, 0.001, 0, 0], boneIndices: [0, 1, 0, 0, 0, 1, 0, 0] },
    node: 0,
    inverse: Float32Array.from([...identity, ...identity]),
    joints: [0, 1],
    differences: Float64Array.of(0.25, -0.25, 0, 0, 0.001, -0.001, 0, 0),
    positions,
    vertices: Int32Array.of(0, 1),
    changes: Float64Array.of(0.5, 0.002),
    radius: 0.1,
    palette: new Float64Array(24),
    evidence: [],
  };
  const moving: number[] = [...identity.slice(0, 12), 2, 0, 0, 1];
  measureDeliveryReduction(study, [identity, moving], undefined, ["still"], new Float64Array(0));
  assert.equal(study.evidence[0]!.maximum, 0.5);
  assert.deepEqual(study.evidence[0]!.witness, ["still", "vertex", "0"]);
  assert.equal(reads, 0);
});
