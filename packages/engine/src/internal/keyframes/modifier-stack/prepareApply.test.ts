import type { IAutoMovieMotionModifier } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareApply } from "./prepareApply";

type Modifier = IAutoMovieMotionModifier<"x", number> & { target: (posture: number) => number };

function modifier(name: string, peak: number, target: (posture: number) => number): Modifier {
  return {
    name,
    stage: "reach",
    channels: ["x"],
    influence: { start: 0, end: 10, rise: 0, fall: 0, peak },
    write: () => assert.fail("the stack writes through its own writer"),
    target,
  };
}

describe("prepareApply", () => {
  const modifiers: readonly Modifier[] = [
    modifier("half", 0.5, () => 10),
    modifier("push", 1, (posture) => posture + 4),
  ];
  const writes: string[] = [];
  const moment = (time: number) => ({
    posture: 0,
    time,
    write: (entry: Modifier, index: number, posture: number): number => {
      writes.push(`${index}:${entry.name}@${posture}`);
      return entry.target(posture);
    },
  });
  const blend = (before: number, after: number, channels: readonly "x"[], weight: number): number => {
    assert.deepEqual(channels, ["x"]);
    return before + (after - before) * weight;
  };

  test("feeds each modifier the pose the earlier ones left", () => {
    writes.length = 0;
    // 0 moves halfway to 10, then fully to 5 + 4.
    assert.equal(prepareApply({ modifiers, blend })(moment(1)), 9);
    assert.deepEqual(writes, ["0:half@0", "1:push@5"]);
  });

  test("runs only the first count modifiers", () => {
    writes.length = 0;
    assert.equal(prepareApply({ modifiers, blend, count: 1 })(moment(1)), 5);
    assert.deepEqual(writes, ["0:half@0"]);
  });

  test("writes nothing where every weight is 0", () => {
    writes.length = 0;
    assert.equal(prepareApply({ modifiers, blend })(moment(10)), 0);
    assert.deepEqual(writes, []);
  });
});
