import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareToClinicalAngle } from "./prepareToClinicalAngle";

describe("prepareToClinicalAngle", () => {
  test("keeps rest and reads the axis frame current at each call", () => {
    const frame: IAutoMovieAxisFrame = { sign: -1, neutral: 10 };
    const read = prepareToClinicalAngle(frame);
    assert.equal(read(null), null);
    assert.equal(read(30), -20);
    frame.sign = 1;
    frame.neutral = -5;
    assert.equal(read(30), 25);
  });

  test("reads the identity without an axis frame", () => {
    const read = prepareToClinicalAngle(undefined);
    assert.ok(Object.is(read(-0), -0));
    assert.equal(read(null), null);
  });
});
