import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeUprightPiano as Piano } from "../../music/AutoMovieArchetypeUprightPiano";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

test("keyboard placement and dip agree with the played keys across independent edits", (): void => {
  const params: Piano.IParams = { depth: 0.61, dip: 0.01 };
  const earlier: Piano.IKeyboard = requireArchetypeFixture(Piano.keyboard(params, 42));
  for (const seed of [undefined, 0, 42, 7, 42])
    for (const input of [{}, params, { depth: 0.62, keyHeight: 0.75, dip: 0.012 }]) {
      const full: ReturnType<typeof Piano.create> = Piano.create(input, seed);
      assert.ok(full.success);
      const selected: Piano.IKeyboard = requireArchetypeFixture(Piano.keyboard(input, seed));
      assert.deepEqual(selected.keybed, full.value.affordance("keybed").frame);
      assert.deepEqual(full.value.siteResult("keybed"), { success: true, value: selected.keybed });
      for (const key of ["key1", "key2", "key88"] as const)
        assert.equal(selected.dip, full.value.affordance(key).travel);
      selected.keybed.translation.z = -1;
    }
  assert.equal(earlier.keybed.translation.z, 0.61 - 0.15 + 0.15 / 2);
  assert.equal(earlier.dip, 0.01);
});

test("a selected keyboard checks unrelated dimensions in draw order and omits publication", (): void => {
  const params: Piano.IParams = {
    get id(): never { throw new Error("publication"); },
    height: -1, blackRise: NaN, mass: 0,
  };
  const rejected: ReturnType<typeof Piano.keyboard> = Piano.keyboard(params, 42);
  assert.ok(!rejected.success);
  assert.deepEqual(rejected, Piano.create(params, 42));
  assert.deepEqual(rejected.errors.map(({ axis }) => axis), ["height", "blackRise", "mass"]);
  const valid: Piano.IParams = { get id(): never { throw new Error("publication"); } };
  assert.ok(Piano.keyboard(valid, 42).success);
  assert.throws(() => Piano.create(valid, 42), /publication/u);
  assert.throws(() => Piano.keyboard({ get depth(): never { throw new Error("dimension"); } }), /dimension/u);
  assert.deepEqual(Piano.keyboard(), Piano.keyboard({}));
});
