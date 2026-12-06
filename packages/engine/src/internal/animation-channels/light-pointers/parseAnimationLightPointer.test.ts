import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { parseAnimationLightPointer } from "./parseAnimationLightPointer";

describe("parseAnimationLightPointer", () => {
  test("reads a light id and property, unescaping the id", () => {
    assert.deepEqual(parseAnimationLightPointer("/lights/key/intensity"), { light: "key", property: "intensity" });
    assert.deepEqual(parseAnimationLightPointer("/lights/rig~1key/intensity"), { light: "rig/key", property: "intensity" });
  });

  test("refuses other shapes, unknown properties, empty ids and non-canonical escapes", () => {
    for (const pointer of [
      "lights/key/intensity",
      "/light/key/intensity",
      "/lights/key/intensity/x",
      "/lights/key/bogus",
      "/lights//intensity",
      "/lights/~2/intensity",
    ])
      assert.equal(parseAnimationLightPointer(pointer), null, pointer);
  });
});
