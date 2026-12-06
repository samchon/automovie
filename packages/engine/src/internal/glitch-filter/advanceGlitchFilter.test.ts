import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { advanceGlitchFilter } from "./advanceGlitchFilter";

describe("advanceGlitchFilter", () => {
  test("takes the input only after it differed on window successive updates", () => {
    let state = { value: false, count: 0 };
    const seen: boolean[] = [];
    for (let i: number = 0; i < 3; ++i) {
      state = advanceGlitchFilter({ state, value: true, window: 3 });
      seen.push(state.value);
    }
    assert.deepEqual(seen, [false, false, true]);
    assert.equal(state.count, 0);
  });

  test("resets the count when the input agrees again (a glitch)", () => {
    let state = advanceGlitchFilter({ state: { value: false, count: 0 }, value: true, window: 3 });
    assert.deepEqual(state, { value: false, count: 1 });
    state = advanceGlitchFilter({ state, value: false, window: 3 });
    assert.deepEqual(state, { value: false, count: 0 });
  });

  test("follows at once for a window of zero or one", () => {
    for (const window of [0, 1])
      assert.deepEqual(
        advanceGlitchFilter({ state: { value: true, count: 0 }, value: false, window }),
        { value: false, count: 0 },
      );
  });

  test("never writes its input state", () => {
    const previous = Object.freeze({ value: false, count: 2 });
    advanceGlitchFilter({ state: previous, value: true, window: 5 });
    assert.deepEqual(previous, { value: false, count: 2 });
  });
});
