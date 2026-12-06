import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanTime } from "./prepareReadHumanTime";

test("resolves the opening and closing seconds on the action clock", () => {
  const read = prepareReadHumanTime({
    end: 3.5,
    events: [{ name: "open", time: 0 }, { name: "close", time: 3.5 }],
  });
  assert.deepEqual([1, "open", 0, "close", 0.5].map(read), [3.5, 0, 0, 3.5, 1.75]);
});

test("reports the requested event and the published alternatives", () => {
  const read = prepareReadHumanTime({
    end: 3.5,
    events: [{ name: "pick", time: 0.25 }, { name: "place", time: 2.5 }],
  });
  assert.throws(() => read("carry"), (error: unknown): boolean => {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(error.kind, "cut");
    assert.equal(error.axis, "event");
    assert.equal(error.value, "carry");
    assert.deepEqual(error.feasible, {
      kind: "alternatives",
      values: ["pick", "place"],
    });
    return true;
  });
});
