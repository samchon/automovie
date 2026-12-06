import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { horseEquineEarProfiles } from "./horseEquineEarProfiles";

describe("horseEquineEarProfiles", (): void => {
  test("weights the 84 stallions' and 131 mares' ear and withers means by count", (): void => {
    const height: number = (84 * 1.566 + 131 * 1.533) / 215;
    const length: number = (84 * 0.18 + 131 * 0.183) / 215;
    const profile = horseEquineEarProfiles();
    assert.ok(nclose(profile.length, length / height, 1e-12));
    // The donkey's width-to-length shape, the only measured one.
    assert.ok(nclose(profile.width, (length * 10.64) / 28.64 / height, 1e-12));
    assert.deepEqual(profile.direction, { x: 0.3, y: 1, z: 0.1 });
  });
});
