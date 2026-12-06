import type { IAutoMovieAxisFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareToRigAngle } from "./prepareToRigAngle";

describe("prepareToRigAngle", () => {
  test("keeps rest and reads the axis frame current at each call", () => {
    const frame: IAutoMovieAxisFrame = { sign: -1, neutral: 10 };
    const read = prepareToRigAngle(frame);
    assert.equal(read(null), null);
    assert.equal(read(-20), 30);
    frame.sign = 1;
    frame.neutral = -5;
    assert.equal(read(-20), -15);
  });

  test("reads the identity without an axis frame", () => {
    const read = prepareToRigAngle(undefined);
    assert.equal(read(5), 5);
    assert.equal(read(null), null);
  });
});
