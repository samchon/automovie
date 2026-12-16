import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreGarmentContact as Contact } from "../../garment/AutoMovieCoreGarmentContact";

function still(xyz: number[]): Contact.IMotion {
  return { start: xyz, end: xyz, indices: [0, 1, 2], deviation: 0 };
}

const trial: Contact.ITrial = {
  cloth: still([-1, -1, 0, 1, -1, 0, 0, 1, 0]),
  wearer: still([0, 0, -0.02, 1, 0, -1, 0, 1, -1]),
  clearance: 0.01, selfClearance: 0, activation: 0.012,
  timeTolerance: 1, budget: 1, collectSupport: true,
};

test("recover the material point opposing a skin corner inside the cloth face", () => {
  const result = Contact.check(trial);
  assert.ok(result.success);
  const support = result.value.support!;
  assert.equal(support.length, 1);
  const hit = support[0]!;
  assert.deepEqual(hit.cloth.weights, [0.25, 0.25, 0.5]);
  assert.equal(hit.wearer.weights[0], 1);
  assert.equal(hit.normal.z, 1);
  assert.equal(hit.gap, 0.01);
  const far = Contact.check({ ...trial, activation: 0.009 });
  assert.ok(far.success && far.value.support?.length === 0);
  const overlap = Contact.check({ ...trial, clearance: 0.021 });
  assert.ok(!overlap.success && overlap.value?.support === undefined);
});

test("support on two crossing edge interiors uses the accepted endpoint and both banks", () => {
  const cloth = still([-1, 0, 0, 1, 0, 0, 0, 0, -1]);
  const wearer = still([0, -1, 0.02, 0, 1, 0.02, 0, 0, 1]);
  const result = Contact.check({ ...trial, cloth, wearer: {
    ...wearer, start: [0, -1, 0.04, 0, 1, 0.04, 0, 0, 1],
  } });
  assert.ok(result.success);
  const hit = result.value.support![0]!;
  assert.deepEqual(hit.cloth.weights, [0.5, 0.5, 0]);
  assert.deepEqual(hit.wearer.weights, [0.5, 0.5, 0]);
  const normal: IAutoMovieVector3 = hit.normal;
  assert.equal(normal.z, -1);
  assert.equal(hit.gap, 0.01);
});
