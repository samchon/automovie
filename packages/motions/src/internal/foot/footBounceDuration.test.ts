import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footBounceDuration } from "./footBounceDuration";

describe("footBounceDuration", (): void => {
  const refusedOn = (count: number, rate: number): string | undefined => {
    try {
      footBounceDuration(count, rate);
      return undefined;
    } catch (error: unknown) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      return error.axis;
    }
  };

  test("lasts the beats over the rate", (): void => {
    assert.equal(footBounceDuration(4, 2), 2);
    assert.equal(footBounceDuration(3, 4), 0.75);
  });

  test("refuses a count that is not a positive whole number", (): void => {
    for (const count of [2.5, 0, -1]) assert.equal(refusedOn(count, 2), "count");
  });

  test("refuses a rate that yields no finite positive duration", (): void => {
    assert.equal(refusedOn(4, 0), "rate");
    assert.equal(refusedOn(4, -2), "rate");
    assert.equal(refusedOn(4, 1e-320), "rate");
  });
});
