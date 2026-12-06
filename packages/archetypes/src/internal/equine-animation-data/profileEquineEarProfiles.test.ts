import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { profileEquineEarProfiles } from "./profileEquineEarProfiles";

describe("profileEquineEarProfiles", (): void => {
  test("divides the ear by the withers height and makes the plate a tenth of its width", (): void => {
    const profile = profileEquineEarProfiles(150, 18, 9);
    assert.ok(nclose(profile.length, 0.12, 1e-15));
    assert.ok(nclose(profile.width, 0.06, 1e-15));
    assert.ok(nclose(profile.plateThickness, 0.006, 1e-15));
  });

  test("points the ear up and out unless a direction is given", (): void => {
    assert.deepEqual(profileEquineEarProfiles(1, 1, 1).direction, { x: 1, y: 1, z: 0 });
    assert.deepEqual(profileEquineEarProfiles(1, 1, 1, { x: 0.3, y: 1, z: 0.1 }).direction, { x: 0.3, y: 1, z: 0.1 });
  });
});
