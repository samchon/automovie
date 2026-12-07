import assert from "node:assert/strict";
import { test } from "vitest";
import type { IChooseBody as IBendChooseBody } from "./IChooseBody";
import { choose } from "./choose";

const body = { measure: { ankleHeight: 0.08, shank: 0.44 } } as IBendChooseBody;

test("keeps a chosen strategy", () => {
  assert.equal(choose(body, { x: 0, y: 0, z: 0 }, "stoop"), "stoop");
  assert.equal(choose(body, { x: 0, y: 2, z: 0 }, "semiSquat"), "semiSquat");
});

test("squats below the mid-shank and stoops from it up", () => {
  assert.equal(choose(body, { x: 0, y: 0.29, z: 0.4 }, "auto"), "semiSquat");
  assert.equal(choose(body, { x: 0, y: 0.301, z: 0.4 }, "auto"), "stoop");
});
