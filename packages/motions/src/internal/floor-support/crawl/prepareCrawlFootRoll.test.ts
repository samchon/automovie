import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { HumanFootRotation } from "../../foot-support/HumanFootRotation";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { prepareHumanRangeLimit } from "../../reach-range/prepareHumanRangeLimit";
import { prepareCrawlFootRoll } from "./prepareCrawlFootRoll";

describe("prepareCrawlFootRoll", () => {
  function standing(heading: number): IAutoMovieMotionHumanFoot.IPlacement {
    return { ankle: { x: 0.1, y: 0.08, z: -0.2 }, rotation: HumanFootRotation(heading, 0) };
  }
  function near(a: IAutoMovieVector3, b: IAutoMovieVector3, label: string): void {
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 1e-12, label);
  }

  test("keeps the toes' tip where it stood while the heel rises and the toes flex", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tip = prepareHumanFootPoint(body, "left", "toe");
    const stood: IAutoMovieMotionHumanFoot.IPlacement = standing(20);
    const roll = prepareCrawlFootRoll(body, "left", stood, 35, 70);
    for (const ratio of [0, 0.3, 0.7, 1]) {
      const { placement, toes } = roll(ratio);
      near(tip(toes)(placement), tip()(stood), `${ratio}`);
    }
  });

  test("flexes the toes with the heel's rise until their range, then turns the foot on them", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const range: number = prepareHumanRangeLimit("rightToes")("flexion")!;
    const roll = prepareCrawlFootRoll(body, "right", standing(0), 0, range + 20);
    const half: number = (range + 20) / 2;
    assert.ok(Math.abs(roll(half / (range + 20)).toes - half) <= 1e-12);
    assert.equal(roll(1).toes, range);
  });

  test("turns the foot the short way round to the tucked heading", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const roll = prepareCrawlFootRoll(body, "left", standing(170), -170, 40);
    const halfway: number = humanFootHeading(roll(0.5).placement.rotation);
    // 170 to -170 is a 20 degree turn through 180, never 340 back through 0.
    assert.ok(Math.abs(Math.abs(halfway) - 180) <= 1e-9, `${halfway}`);
    assert.ok(Math.abs(humanFootHeading(roll(1).placement.rotation) - -170) <= 1e-9);
  });
});
