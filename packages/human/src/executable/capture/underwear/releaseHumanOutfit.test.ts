import assert from "node:assert/strict";
import { it } from "vitest";

import { releaseHumanOutfit } from "./releaseHumanOutfit";

it("releases independent, nested and empty resource sets without sharing any failure", () => {
  const order: string[] = [];
  const first = new RangeError("Invalid button.");
  const last = { id: "seam", layer: 1 };
  const inner = new Error("Detached thread.");
  const runs: (() => void)[] = [
    () => { order.push("button"); throw first; },
    () => {
      order.push("thread");
      assert.throws(() => releaseHumanOutfit([() => { throw inner; }]), (fault) => fault === inner);
      releaseHumanOutfit([]);
    },
    () => { order.push("cut"); },
    () => { order.push("seam"); throw last; },
    () => { order.push("mesh"); },
  ];
  assert.throws(() => releaseHumanOutfit(runs), (fault) => {
    assert.ok(fault instanceof AggregateError);
    assert.equal(fault.errors.length, 2);
    assert.equal(fault.errors[0], first);
    assert.equal(fault.errors[1], last);
    return true;
  });
  assert.deepEqual(order, ["button", "thread", "cut", "seam", "mesh"]);
  const vertices = new Float32Array(3 * 4096).fill(1);
  const panels = [new Uint8Array(1), new Uint8Array(5), new Uint8Array(32)];
  releaseHumanOutfit([
    () => { vertices.fill(0); },
    ...panels.map((panel) => () => { panel.fill(1); }),
  ]);
  assert.ok(vertices.every((value) => value === 0));
  for (const panel of panels) assert.ok(panel.every((value) => value === 1));
});
