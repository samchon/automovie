import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITurning } from "./ITurning";
import { prepareSplit } from "./prepareSplit";

describe("prepareSplit", (): void => {
  const turning = (turn: (t: number) => number): ITurning => ({
    command: "turn",
    axis: "heading",
    stops: [],
    turn,
  });

  test("splits an even turn into its total over the step, rounded up", (): void => {
    // 90 degrees per second.
    const split = prepareSplit(turning((t: number): number => 90 * t), 20);
    assert.equal(split(0, 1), 5);
    assert.equal(split(0, 0.25), 2);
    assert.equal(split(0, 0.2), 1);
  });

  test("keeps one piece for a segment that does not turn", (): void => {
    assert.equal(prepareSplit(turning((): number => 12), 1)(0, 4), 1);
  });

  test("splits until the steepest piece fits the step", (): void => {
    // Turns 80 degrees in its first quarter second, then holds.
    const split = prepareSplit(
      turning((t: number): number => 80 * Math.min(1, 4 * t)),
      30,
    );
    // Ten pieces turn 32 degrees each over the ramp; eleven turn 29.1.
    assert.equal(split(0, 1), 11);
  });
});
