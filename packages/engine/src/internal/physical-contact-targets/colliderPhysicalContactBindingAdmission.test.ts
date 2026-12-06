import type { IAutoMoviePhysicalProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { colliderPhysicalContactBindingAdmission } from "./colliderPhysicalContactBindingAdmission";

describe("colliderPhysicalContactBindingAdmission", () => {
  const palm = { id: "palm", material: "skin" };
  const profile = {
    segments: [
      { bone: "hand", shapes: [{ id: "finger", material: "skin" }, palm] },
      { bone: "foot", shapes: [{ id: "palm", material: "rubber" }] },
    ],
  } as unknown as IAutoMoviePhysicalProfile;

  test("finds a shape by its bone and id", () => {
    assert.equal(colliderPhysicalContactBindingAdmission(profile, "hand", "palm"), palm);
  });

  test("finds nothing for an unknown bone or shape", () => {
    assert.equal(colliderPhysicalContactBindingAdmission(profile, "head", "palm"), undefined);
    assert.equal(colliderPhysicalContactBindingAdmission(profile, "hand", "heel"), undefined);
  });
});
