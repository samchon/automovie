import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionClock } from "./prepareMotionClock";

describe("prepareMotionClock", () => {
  // A clock that records the window each reader is asked for and returns a
  // reader that names it.
  function clock(asked: string[]) {
    return {
      linear: (start: string, end: string) => {
        asked.push(`linear ${start}-${end}`);
        return (t: number): number => t;
      },
      ratio: (start: string, end: string) => {
        asked.push(`ratio ${start}-${end}`);
        return (t: number): number => t * t;
      },
    };
  }

  test("binds the uniform and the eased reader of one window, once each", () => {
    const asked: string[] = [];
    const prepared = prepareMotionClock(clock(asked), "kneel", "settle");
    assert.deepEqual(asked, ["linear kneel-settle", "ratio kneel-settle"]);
    assert.equal(prepared.linear(0.5), 0.5);
    assert.equal(prepared.progress(0.5), 0.25);
    assert.equal(asked.length, 2);
  });
});
