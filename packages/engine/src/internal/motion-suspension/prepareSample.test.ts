import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAdvance } from "./IAdvance";
import { prepareBody } from "./prepareBody";
import { prepareSample } from "./prepareSample";
import { scalar } from "./scalar";

describe("prepareSample", () => {
  test("reads pitch, roll and heave from the three advances at the same elapsed time", () => {
    const advance = (scale: number): IAdvance => (t: number) => scalar(scale * t, 0);
    const sample = prepareSample(prepareBody(), [advance(0), advance(0), advance(2)])(0.5);
    assert.equal(sample.pitch, 0);
    assert.equal(sample.roll, 0);
    assert.equal(sample.heave, 1);
    assert.deepEqual(sample.offset.translation, { x: 0, y: 1, z: 0 });
  });

  test("passes the pitch and roll advances in order", () => {
    const advance = (value: number): IAdvance => () => scalar(value, 0);
    const sample = prepareSample(prepareBody(), [advance(10), advance(-20), advance(0)])(1);
    assert.equal(sample.pitch, 10);
    assert.equal(sample.roll, -20);
  });
});
