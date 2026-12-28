import assert from "node:assert/strict";
import { test } from "vitest";

import { shareHumanRings } from "./shareHumanRings";

test("shareHumanRings scans weight columns sequentially and preserves exact shares", (): void => {
  const palette: readonly string[] = ["hips", "chest", "leftUpperArm", "leftLowerArm"];
  const parents: ReadonlyMap<string, string | null> = new Map([
    ["hips", null],
    ["chest", "hips"],
    ["leftUpperArm", "chest"],
    ["leftLowerArm", "leftUpperArm"],
  ]);
  const vertexCount: number = 64;
  const raw: Float64Array[] = palette.map(() => new Float64Array(vertexCount));
  for (let v: number = 0; v < vertexCount; ++v) {
    if (v === 0) {
      // Ring vertex on leftUpperArm with mixed trunk + arm heat.
      raw[1]![v] = 0.4;
      raw[2]![v] = 0.45;
      raw[3]![v] = 0.15;
    } else if (v === 1) {
      // Ring vertex on leftUpperArm with zero arm heat (fallback to assigned bone).
      raw[0]![v] = 1;
    } else if (v % 3 === 0) {
      // Free vertex blended between trunk and arm (not known).
      raw[1]![v] = 0.5;
      raw[2]![v] = 0.5;
    } else {
      // Pure trunk vertex (known without ring).
      raw[0]![v] = 0.3;
      raw[1]![v] = 0.7;
    }
  }
  let switches: number = 0;
  let lastSlot: number = -1;
  const tracked: ArrayLike<number>[] = raw.map((col, slot) =>
    new Proxy(col, {
      get(target, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) {
          if (slot !== lastSlot) {
            ++switches;
            lastSlot = slot;
          }
        }
        return Reflect.get(target, prop, target);
      },
    }),
  );

  const known = shareHumanRings(
    { limbs: ["leftUpperArm"], bones: new Map([[0, "leftUpperArm"], [1, "leftUpperArm"]]) },
    palette,
    parents,
    tracked,
    1e-4,
  );

  // Slot-major scan touches each of 4 columns twice (accumulate + normalize) -> <= 8 switches.
  // Positive control: a vertex-major scan across 64 vertices x 4 slots makes > 200 column switches.
  assert.ok(switches <= 2 * palette.length, `expected <= ${2 * palette.length} column switches, got ${switches}`);
  assert.equal(known.has(3), false);
  // Vertex 0: leftUpperArm (0.45) + leftLowerArm (0.15) normalized to (0.75, 0.25).
  assert.ok(Math.abs(known.get(0)!.get(2)! - 0.75) < 1e-12);
  assert.ok(Math.abs(known.get(0)!.get(3)! - 0.25) < 1e-12);
  assert.equal(known.get(0)!.has(1), false);
  // Vertex 1: zero arm heat falls back to assigned leftUpperArm (slot 2) with weight 1.
  assert.deepEqual([...known.get(1)!.entries()], [[2, 1]]);
  // Vertex 2: pure trunk vertex keeps (0.3, 0.7).
  assert.ok(Math.abs(known.get(2)!.get(0)! - 0.3) < 1e-12);
  assert.ok(Math.abs(known.get(2)!.get(1)! - 0.7) < 1e-12);
});
