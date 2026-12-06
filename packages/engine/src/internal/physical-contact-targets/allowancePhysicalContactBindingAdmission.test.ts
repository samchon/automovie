import type { IAutoMoviePhysicalProfile, IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { allowancePhysicalContactBindingAdmission } from "./allowancePhysicalContactBindingAdmission";

describe("allowancePhysicalContactBindingAdmission", () => {
  const profile = {
    materials: [
      { id: "pad", compliance: 1e-4, maximumCompression: 0.01 },
      { id: "steel", compliance: 0, maximumCompression: 0.02 },
      { id: "foam", compliance: 1e-3 },
    ],
  } as unknown as IAutoMoviePhysicalProfile;
  const shape = (material: string): IAutoMoviePhysicalShape =>
    ({ material }) as unknown as IAutoMoviePhysicalShape;

  test("allows a compliant material's compression", () => {
    assert.equal(allowancePhysicalContactBindingAdmission(profile, shape("pad")), 0.01);
  });

  test("allows nothing for a rigid, unbounded, unknown or missing material", () => {
    assert.equal(allowancePhysicalContactBindingAdmission(profile, shape("steel")), 0);
    assert.equal(allowancePhysicalContactBindingAdmission(profile, shape("foam")), 0);
    assert.equal(allowancePhysicalContactBindingAdmission(profile, shape("glass")), 0);
    assert.equal(allowancePhysicalContactBindingAdmission(profile, undefined), 0);
  });
});
