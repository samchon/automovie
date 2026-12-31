import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { applyHumanFaceGains } from "./applyHumanFaceGains";

test.each([32, 64])("keeps the declared difference between %i channel pairs below the skin cutoff", (n): void => {
  let reads: number = 0;
  const channels = Array.from({ length: n }, (_, i) => "press" + i);
  const motions: IAutoMovieMeshMorphTarget[] = channels.flatMap((name) =>
    ["Left", "Right"].map((side, vertex) => ({
      name: name + side, indices: [vertex], positions: [0, 0.006, 0], normals: [0, 0, 0],
    })));
  const counted = new Proxy(motions, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const gain: number = 0.99999;
  applyHumanFaceGains(counted, Object.fromEntries(channels.map((name) => [name + "Left", gain])),
    Int32Array.of(1, 0), 1e-5);
  assert.deepEqual({
    first: motions[0]!.positions[1],
    last: motions.at(-1)!.positions[1],
    withinBudget: reads <= 2 * motions.length,
  }, { first: gain * 0.006, last: 0.006, withinBudget: true }, String(reads));
});

test("equal gains reconcile tiny solve differences even when the left motion comes first", (): void => {
  const motions: IAutoMovieMeshMorphTarget[] = [
    { name: "pressLeft", indices: [0], positions: [0, 0.006001, 0], normals: [0, 0, 0] },
    { name: "pressRight", indices: [1], positions: [0, 0.006, 0], normals: [0, 0, 0] },
  ];
  applyHumanFaceGains(motions, { pressLeft: 0.5, pressRight: 0.5 }, Int32Array.of(1, 0), 1e-5);
  assert.equal(motions[0]!.positions[1], 0.003);
});
