
import assert from "node:assert/strict";
import { test } from "vitest";
import { across } from "./across";

void test("crosses the up axis with a non-vertical first leg", (): void => {
  assert.deepEqual(across([{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]), { x: 0, y: 0, z: -1 });
});

void test("crosses the x axis with a near-vertical first leg", (): void => {
  assert.deepEqual(across([{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }]), { x: 0, y: 0, z: 1 });
});
