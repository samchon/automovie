import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { regionOf } from "./regionOf";

describe("regionOf", () => {
  test("pushes glasses at the nose bridge whatever the asked region", () => {
    assert.equal(regionOf("pushGlasses", "left", "cheekLeft"), "noseBridge");
  });

  test("scratches the touching hand's own temple", () => {
    assert.equal(regionOf("scratchHead", "left", "cheekRight"), "templeLeft");
    assert.equal(regionOf("scratchHead", "right", "cheekLeft"), "templeRight");
  });

  test("touches the asked region for any other kind", () => {
    assert.equal(regionOf("touchFace", "right", "cheekRight"), "cheekRight");
  });
});
