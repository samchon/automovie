import { assert, describe, it } from "../../../../../test/src/support/unit";
import { HumanBikeGuideHeading } from "./HumanBikeGuideHeading";
import type { IHumanBikeGuidePath } from "./IHumanBikeGuidePath";
import { findBikeGuideStops } from "./findBikeGuideStops";
import { planBikeGuideSteps } from "./planBikeGuideSteps";
import { prepareBikeGuideIndexAt } from "./prepareBikeGuideIndexAt";

describe("bicycle guidance", () => {
  it("distinguishes a full foot swing at a stop from a brief slowdown", () => {
    assert.deepEqual(
      findBikeGuideStops({
        times: [0, 1, 1.25, 2, 2.5, 3],
        distances: [0, 1, 1, 2, 2, 3],
      }),
      [2, 3],
    );
  });

  it("interpolates foot landings and brings the second foot alongside", () => {
    const path: IHumanBikeGuidePath = {
      times: [0, 2],
      distances: [0, 1],
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
      turns: [0, 0],
    };
    const steps = planBikeGuideSteps(path, 0, 1, 1.25);
    const expected = [
      { at: 0.5125, land: 0.5125 },
      { at: 1, land: 1.5125 },
      { at: 1, land: 1.75625 },
    ];
    assert.equal(steps.length, expected.length);
    for (const [index, step] of steps.entries()) {
      assert.ok(Math.abs(step.at - expected[index]!.at) < 1e-10);
      assert.ok(Math.abs(step.land - expected[index]!.land) < 1e-10);
    }
    const indexAt = prepareBikeGuideIndexAt(path);
    assert.equal(indexAt(0), 0);
    assert.equal(indexAt(0.75), 1);
  });

  it("reads a positive quarter turn about the world up axis", () => {
    const heading = HumanBikeGuideHeading({
      x: 0,
      y: Math.SQRT1_2,
      z: 0,
      w: Math.SQRT1_2,
    });
    assert.ok(Math.abs(heading - 90) < 1e-10);
  });
});
