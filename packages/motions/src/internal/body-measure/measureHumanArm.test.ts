import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanArm } from "./measureHumanArm";

describe("measureHumanArm", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Dyadic links, so every sum below is exact: a quarter metre of upper arm,
  // an eighth of forearm and a sixteenth of hand.
  const measure: IAutoMovieBodyMeasure = {
    ...body.measure,
    upperArm: 0.25,
    forearm: 0.125,
    hand: 0.0625,
  };

  test("reaches the wrist by the upper arm and the forearm, by default", (): void => {
    assert.equal(measureHumanArm({ measure }), 0.375);
    assert.equal(measureHumanArm({ measure }, "wrist"), 0.375);
  });

  test("reaches the palm's middle half a hand past the wrist", (): void => {
    assert.equal(measureHumanArm({ measure }, "palm"), 0.40625);
  });

  test("reaches the fingertip a whole hand past the wrist", (): void => {
    assert.equal(measureHumanArm({ measure }, "tip"), 0.4375);
  });

  test("orders the reaches of a real body wrist, palm, tip, a half hand apart", (): void => {
    const wrist: number = measureHumanArm(body, "wrist");
    const palm: number = measureHumanArm(body, "palm");
    const tip: number = measureHumanArm(body, "tip");
    assert.ok(wrist < palm && palm < tip);
    assert.ok(Math.abs(palm - wrist - (tip - palm)) < 1e-12);
    assert.ok(Math.abs(tip - wrist - body.measure.hand) < 1e-12);
  });
});
