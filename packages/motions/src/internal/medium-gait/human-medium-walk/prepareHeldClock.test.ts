import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareHeldClock } from "./prepareHeldClock";

test("prepareHeldClock", async (t) => {
  // Toe-offs at walk seconds 1 and 2, each held half a second.
  const clock = prepareHeldClock([1, 2], 0.5);

  await t.test("runs the walk's clock up to the first toe-off unchanged", () => {
    assert.equal(clock.walk(0.5), 0.5);
    assert.equal(clock.walk(1), 1);
  });

  await t.test("holds the toe-off through each pause and shifts the clock after it", () => {
    assert.equal(clock.walk(1.25), 1);
    assert.equal(clock.walk(1.5), 1);
    assert.equal(clock.walk(2), 1.5);
    assert.equal(clock.walk(2.5), 2);
    assert.equal(clock.walk(2.75), 2);
    assert.equal(clock.walk(3.5), 2.5);
  });

  await t.test("places a walk second after the pauses before it", () => {
    assert.equal(clock.film(0.5, false), 0.5);
    assert.equal(clock.film(1, false), 1);
    assert.equal(clock.film(1.5, false), 2);
    assert.equal(clock.film(2.5, false), 3.5);
  });

  await t.test("adds the pause at a toe-off the walk is leaving", () => {
    assert.equal(clock.film(1, true), 1.5);
    assert.equal(clock.film(2, true), 3);
  });

  await t.test("leaves a walk with no toe-off on its own clock", () => {
    const free = prepareHeldClock([], 0.5);
    assert.equal(free.walk(3), 3);
    assert.equal(free.film(3, true), 3);
  });
});
