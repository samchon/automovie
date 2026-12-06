import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { sameContactSide } from "./sameContactSide";

describe("sameContactSide", () => {
  it("requires the same body, bone, shape and material", () => {
    const side = { body: "a", bone: "root", shape: "surface", material: "solid" };
    assert.equal(sameContactSide(side, { ...side }), true);
    for (const key of ["body", "bone", "shape", "material"] as const)
      assert.equal(sameContactSide(side, { ...side, [key]: "other" }), false);
  });
});
