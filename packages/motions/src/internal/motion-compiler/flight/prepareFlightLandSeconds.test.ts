import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareFlightLandSeconds } from "./prepareFlightLandSeconds";

const LONGEST: number = 1.8;

describe("prepareFlightLandSeconds", () => {
  let body: IAutoMovieMotionHumanBody;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
  });

  test("clamps slow and non-descending arrivals to the longest settling time", () => {
    const seconds = prepareFlightLandSeconds(body);
    for (const descent of [0, -1, 0.001, 0.01]) {
      assert.equal(seconds(descent), LONGEST, `descent ${descent}`);
    }
  });

  test("keeps the settling time inversely proportional to a hard descent", () => {
    const seconds = prepareFlightLandSeconds(body);
    const fast: number = seconds(12);
    const faster: number = seconds(8);
    assert.ok(fast > 0 && Number.isFinite(fast));
    assert.ok(fast < faster && faster < LONGEST);
    assert.ok(Math.abs(fast * 12 - faster * 8) <= 1e-12 * fast * 12);
  });
});
