import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareClipStartSchedule } from "./prepareClipStartSchedule";

describe("prepareClipStartSchedule", () => {
  test("counts the candidates started at or before a time", () => {
    const ordered = [0, 1, 1, 3].map((start, clip) => ({ clip, track: { start } }));
    const schedule = prepareClipStartSchedule(ordered);
    assert.strictEqual(schedule.ordered, ordered);
    assert.equal(schedule.shared, false);
    assert.deepEqual(
      [-1, 0, 0.5, 1, 2, 3, 5].map((t) => schedule.next(t, undefined)),
      [0, 1, 1, 3, 3, 4, 4],
    );
  });
});
