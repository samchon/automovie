import { assert, test } from "../../../../../../test/src/support/unit";
import { stopDropRollTimeline } from "./stopDropRollTimeline";

test("places the drop and four default rolls on one clock", () => {
  const timeline = stopDropRollTimeline(undefined, 0.2);
  assert.equal(timeline.rolls, 4);
  assert.deepEqual(
    timeline.events.map(({ name }) => name),
    ["stop", "drop", "down", "end"],
  );
  const expected = [0, 0.3, 0.5, 4.1];
  for (const [index, event] of timeline.events.entries())
    assert.ok(Math.abs(event.time - expected[index]!) < 1e-12);
  assert.ok(Math.abs(timeline.duration - 4.1) < 1e-12);
});

test("rounds on the half-count boundary and refuses a result of zero", () => {
  const timeline = stopDropRollTimeline(1.5, 0.2);
  assert.equal(timeline.rolls, 2);
  assert.ok(Math.abs(timeline.duration - 2.3) < 1e-12);
  assert.throws(() => stopDropRollTimeline(0.49, 0.2), {
    kind: "parameter",
    axis: "rolls",
    value: 0,
  });
});
