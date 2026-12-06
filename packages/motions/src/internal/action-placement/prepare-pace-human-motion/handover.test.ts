import type { IAutoMovieMotionHumanArmPlanned } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { handover } from "./handover";

describe("handover", () => {
  test("starts a first pace with no warm arms and no seating", () => {
    const first = handover(undefined);
    assert.deepEqual(first.warm, []);
    assert.deepEqual(first.last, []);
    assert.equal(first.seating, undefined);
    assert.equal("refuse" in first, false);
  });

  test("numbers its actions in order from zero", () => {
    const first = handover(undefined);
    assert.deepEqual([first.next(), first.next(), first.next()], [0, 1, 2]);
    assert.equal(handover(undefined).next(), 0);
  });

  test("warms from the previous pace's arms into a list of its own", () => {
    // The warm arms pass through untouched.
    const arms = [{}, {}] as unknown as readonly IAutoMovieMotionHumanArmPlanned.IWarm[];
    const next = handover({ arms, seats: undefined });
    assert.equal(next.warm, arms);
    assert.deepEqual(next.last, arms);
    assert.notEqual(next.last, arms);
  });

  test("passes the refusal hook on when given", () => {
    const refuse = (): void => {};
    assert.equal(handover(undefined, refuse).refuse, refuse);
  });
});
