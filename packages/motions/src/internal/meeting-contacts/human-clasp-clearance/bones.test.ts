import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { bones } from "./bones";

describe("bones", () => {
  test("starts with the side's forearm and hand and names each bone once", () => {
    for (const side of ["left", "right"] as const) {
      const listed = bones(side);
      assert.deepEqual(listed.slice(0, 2), [`${side}LowerArm`, `${side}Hand`]);
      assert.equal(new Set(listed).size, listed.length);
      assert.ok(listed.every((bone) => bone.startsWith(side)), side);
      assert.ok(listed.length > 2);
    }
  });

  test("mirrors the two sides bone for bone", () => {
    assert.deepEqual(bones("left").map((bone) => bone.slice("left".length)), bones("right").map((bone) => bone.slice("right".length)));
  });
});
