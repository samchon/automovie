import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareBody } from "./prepareBody";

describe("prepareBody", () => {
  const body = prepareBody();

  test("lifts the body by its heave with no rotation or scale", () => {
    const sample = body(0, 0, 0.04);
    assert.equal(sample.heave, 0.04);
    assert.deepEqual(sample.offset.translation, { x: 0, y: 0.04, z: 0 });
    assert.deepEqual(sample.offset.rotation, { x: 0, y: 0, z: 0, w: 1 });
    assert.deepEqual(sample.offset.scale, { x: 1, y: 1, z: 1 });
  });

  test("pitches about +X before rolling about +Z", () => {
    const pitched = body(90, 0, 0).offset.rotation;
    assert.ok(nclose(pitched.x, Math.SQRT1_2, 1e-15) && nclose(pitched.w, Math.SQRT1_2, 1e-15));
    // (cos45 + k sin45)(cos45 + i sin45) = ½ + ½i + ½j + ½k
    const both = body(90, 90, 0);
    assert.equal(both.pitch, 90);
    assert.equal(both.roll, 90);
    for (const value of [both.offset.rotation.x, both.offset.rotation.y, both.offset.rotation.z, both.offset.rotation.w])
      assert.ok(nclose(value, 0.5, 1e-15));
  });
});
