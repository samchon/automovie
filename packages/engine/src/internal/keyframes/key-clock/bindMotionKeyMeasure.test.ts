import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionKeyClock } from "./IMotionKeyClock";
import type { IMotionKeyLocation } from "./IMotionKeyLocation";
import { bindMotionKeyMeasure } from "./bindMotionKeyMeasure";

describe("bindMotionKeyMeasure", () => {
  test("locates once per read and passes each reader its side", () => {
    const located: number[] = [];
    const calls: string[] = [];
    const clock: IMotionKeyClock = {
      times: [0, 1],
      spans: [],
      locate: (t: number): IMotionKeyLocation => {
        located.push(t);
        return { type: "inside", segment: 0, share: t };
      },
    };
    const measure = bindMotionKeyMeasure(clock, {
      value: (at: IMotionKeyLocation): number => {
        calls.push(`value ${at.type === "inside" ? at.share : "-"}`);
        return 2;
      },
      rate: (at: IMotionKeyLocation, incoming: boolean): number => {
        calls.push(`rate ${at.type === "inside" ? at.share : "-"} ${incoming}`);
        return incoming ? -1 : 1;
      },
    });
    assert.equal(measure.at(0.25), 2);
    assert.equal(measure.rate(0.5), 1);
    assert.equal(measure.rateBefore(0.75), -1);
    assert.deepEqual(measure.sample(0.125), { value: 2, rate: 1 });
    assert.deepEqual(located, [0.25, 0.5, 0.75, 0.125]);
    assert.deepEqual(calls, [
      "value 0.25",
      "rate 0.5 false",
      "rate 0.75 true",
      "value 0.125",
      "rate 0.125 false",
    ]);
  });
});
