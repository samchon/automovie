import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureHumanLeg } from "./measureHumanLeg";

describe("measureHumanLeg", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // Dyadic links, so every sum below is exact.
  const measure: IAutoMovieBodyMeasure = {
    ...body.measure,
    thigh: 0.5,
    shank: 0.375,
    ankleHeight: 0.0625,
  };

  test("reaches the ankle by the thigh and the shank, by default", (): void => {
    assert.equal(measureHumanLeg({ measure }), 0.875);
    assert.equal(measureHumanLeg({ measure }, "ankle"), 0.875);
  });

  test("reaches the sole the ankle's height below the ankle", (): void => {
    assert.equal(measureHumanLeg({ measure }, "sole"), 0.9375);
  });

  test("leaves the sole of a real body exactly its ankle height past the ankle", (): void => {
    assert.ok(
      Math.abs(
        measureHumanLeg(body, "sole") -
          measureHumanLeg(body, "ankle") -
          body.measure.ankleHeight,
      ) < 1e-12,
    );
  });
});
