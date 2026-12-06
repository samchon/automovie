import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { donkeyEquineEarProfiles } from "./donkeyEquineEarProfiles";

describe("donkeyEquineEarProfiles", (): void => {
  test("scales the surveyed donkeys' 28.64 by 10.64 cm ears to their 108.04 cm withers", (): void => {
    const profile = donkeyEquineEarProfiles();
    assert.ok(nclose(profile.length, 28.64 / 108.04, 1e-15));
    assert.ok(nclose(profile.width, 10.64 / 108.04, 1e-15));
  });
});
