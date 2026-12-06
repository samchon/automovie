import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareGaitRoot } from "./prepareGaitRoot";

describe("prepareGaitRoot", () => {
  test("reads no root for a gait without a bob", () => {
    assert.equal(prepareGaitRoot({ name: "walk", period: 1, limbs: [] })(0.3), null);
  });

  test("bobs the root vertically by a sine of the shifted cycle", () => {
    // A 2 s cycle shifted a quarter: the crest is at t = 0, the trough at t = 1.
    const root = prepareGaitRoot({
      name: "trot",
      period: 2,
      rootBob: { phase: 0.25, center: 0.1, amplitude: 0.05 },
      limbs: [],
    });
    const crest = root(0)!;
    assert.ok(nclose(crest.translation.y, 0.15, 1e-15));
    assert.equal(crest.translation.x, 0);
    assert.equal(crest.translation.z, 0);
    assert.deepEqual(crest.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(crest.scale, { x: 1, y: 1, z: 1 });
    assert.ok(nclose(root(1)!.translation.y, 0.05, 1e-15));
    // Whole cycles and negative seconds wrap to the same reading.
    assert.ok(nclose(root(4.5)!.translation.y, root(0.5)!.translation.y, 1e-15));
    assert.ok(nclose(root(-1.5)!.translation.y, root(0.5)!.translation.y, 1e-15));
  });
});
