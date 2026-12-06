import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hospitalBedConstruction } from "./hospitalBedConstruction";

describe("hospitalBedConstruction", (): void => {
  test("builds the GoBed II's 0.91 m by 2.13 m patient surface with siderails at the fixed mass", (): void => {
    const bed = hospitalBedConstruction({ mass: 180 }, 7);
    assert.equal(bed.properties.mass, 180);
    const surface = bed.affordance("surface");
    assert.equal(surface.width, 0.91);
    assert.equal(surface.depth, 2.13);
    assert.equal(bed.affordance("leftRail").kind, "bar");
  });

  test("draws the same litter height for the same seed", (): void => {
    assert.deepEqual(hospitalBedConstruction({}, 3).parts, hospitalBedConstruction({}, 3).parts);
  });
});
