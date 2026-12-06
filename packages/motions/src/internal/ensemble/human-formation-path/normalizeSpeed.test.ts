import type { IAutoMovieMotionHumanFormationSpeed } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { normalizeSpeed } from "./normalizeSpeed";

describe("normalizeSpeed", () => {
  test("reads a bare number as a cruise speed", () => {
    assert.deepEqual(normalizeSpeed(1.4), { type: "cruise", speed: 1.4 });
  });

  test("tags untagged marks, keeping the marks themselves", () => {
    const marks = [
      { time: 0, speed: 0.5 },
      { time: 2, speed: 1.2 },
    ];
    const tagged = normalizeSpeed({ marks });
    assert.deepEqual(tagged, { type: "marks", marks });
    assert.ok(tagged.type === "marks" && tagged.marks === marks);
  });

  test("keeps a tagged speed as given", () => {
    const cruise: IAutoMovieMotionHumanFormationSpeed = { type: "cruise", speed: 2 };
    assert.equal(normalizeSpeed(cruise), cruise);
  });
});
