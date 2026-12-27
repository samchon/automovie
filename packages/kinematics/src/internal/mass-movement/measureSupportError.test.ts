import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBearingQuestion } from "./IBearingQuestion";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { measureSupportError } from "./measureSupportError";

test("the same two normal forces have to balance both weight and moment", (): void => {
  const origin = { x: 0, y: 0, z: 0 };
  const question: IBearingQuestion = {
    force: { ...origin, y: 10 }, twist: 0, height: 0, near: 1e-6,
    contacts: [{
      relation: 0, normal: { ...origin, y: 1 }, friction: 0,
      corners: [{ ...origin, x: -1 }, { ...origin, x: 1 }],
      pull: null, force: null, most: null, share: null, habit: null,
    }],
  };
  const system = buildBoundedSystem(question, origin, 1, Infinity);
  assert.ok(system);
  for (const forces of [[0.25, 0.75], Float64Array.of(0.25, 0.75)]) {
    const x = [0.5, 0, ...forces];
    assert.equal(measureSupportError(question, origin, 1, system, x, 0.5, 0, 0), 0);
    assert.equal(measureSupportError(question, origin, 1, system, x, 0, 0, 0), null);
    assert.equal(measureSupportError(question, origin, 1, system, x, 0.5, 0, 0.125), 0.125);
    assert.equal(measureSupportError({ ...question, force: origin }, origin, 1, system, x, 0.5, 0, 0), null);
  }
});
