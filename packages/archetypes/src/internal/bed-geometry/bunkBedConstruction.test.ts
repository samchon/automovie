import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bunkBedConstruction } from "./bunkBedConstruction";

describe("bunkBedConstruction", (): void => {
  test("builds the MYDAL bunk's 0.9 m by 2 m lower surface at the fixed mass, resting on wood", (): void => {
    const bed = bunkBedConstruction({ mass: 60 }, 7);
    assert.equal(bed.properties.mass, 60);
    const surface = bed.affordance("surface");
    assert.equal(surface.width, 0.9);
    assert.equal(surface.depth, 2);
    assert.equal(bed.surface("post-1"), "wood");
  });

  test("draws the same mattress thickness for the same seed", (): void => {
    assert.deepEqual(bunkBedConstruction({}, 3).parts, bunkBedConstruction({}, 3).parts);
  });
});
