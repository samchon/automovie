import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measurementRestitutionArchetype } from "./measurementRestitutionArchetype";

test("finds Jankowski's steel-on-steel row at its own 1 m/s impact speed", (): void => {
  const row = measurementRestitutionArchetype("steel", "steel", 1);
  assert.ok(row);
  // Jankowski 2007, Tables 1 and 2: e from 0.514 to 0.6239.
  assert.deepEqual(row.range, [0.514, 0.6239]);
});

test("reads no row at any other speed, nor for a pair no source measured", (): void => {
  assert.equal(measurementRestitutionArchetype("steel", "steel", 1.5), null);
  assert.equal(measurementRestitutionArchetype("steel", "steel", 1 + Number.EPSILON), null);
  assert.equal(measurementRestitutionArchetype("glass", "rubber", 1), null);
});
