import type { IAutoMovieMotionHumanForceSustainedInput, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareValue } from "./prepareValue";

const input = (force: IAutoMovieMotionHumanForceSustainedInput["force"]): IAutoMovieMotionHumanForceSustainedInput => ({
  kind: "sustained",
  subject: "a",
  at: "mouth",
  start: 0,
  end: 1,
  force,
});

describe("prepareValue", () => {
  test("tags a bare vector as a constant", () => {
    const value = { x: 0, y: 0, z: -40 };
    assert.deepEqual(prepareValue(input(value)), { type: "constant", value });
  });

  test("tags a bare rule, reading it with the authored force as its receiver", () => {
    const authored: IAutoMovieMotionHumanForceSustainedInput = input(function (
      this: IAutoMovieMotionHumanForceSustainedInput,
      t: number,
    ): IAutoMovieVector3 {
      return { x: this.end * t, y: 0, z: 0 };
    });
    const value = prepareValue({ ...authored, end: 4 });
    assert.equal(value.type, "rule");
    if (value.type === "rule") assert.deepEqual(value.read(0.5), { x: 2, y: 0, z: 0 });
  });

  test("keeps a tagged value as given", () => {
    const tagged = { type: "constant" as const, value: { x: 1, y: 2, z: 3 } };
    assert.equal(prepareValue(input(tagged)), tagged);
  });
});
