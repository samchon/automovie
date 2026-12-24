import assert from "node:assert/strict";
import { test } from "vitest";

import { normal } from "./normal";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";

const jet = (s: number[], t: number[]): IAutoMovieLoftSurfaceJet => ({ s, t }) as unknown as IAutoMovieLoftSurfaceJet;

void test("returns the unit t cross s surface normal", (): void => {
  assert.deepEqual(normal(jet([2, 0, 0], [0, 3, 0])), [0, 0, -1]);
});

void test("returns null where the tangents are parallel", (): void => {
  assert.equal(normal(jet([1, 0, 0], [2, 0, 0])), null);
});
