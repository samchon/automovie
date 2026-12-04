import { AutoMovieEnginePhysicalGlitchFilter as Filter } from "@automovie/engine";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

describe("advance", () => {
  it("requires consecutive disagreement and resets the count on agreement", () => {
    const initial: Filter.IState = { value: false, count: 0 };
    const pending: Filter.IState = { value: false, count: 1 };
    assert.deepEqual(Filter.set(), initial);
    const once = Filter.advance({ state: initial, value: true, window: 2 });
    assert.deepEqual(once, pending);
    assert.deepEqual(
      Filter.advance({ state: once, value: false, window: 2 }),
      initial,
    );
    assert.deepEqual(
      Filter.advance({ state: once, value: true, window: 2 }),
      { value: true, count: 0 },
    );
  });

  for (const window of [0, 1])
    it(`accepts the first change when the window is ${window}`, () => {
      assert.deepEqual(
        Filter.advance({ state: Filter.set(), value: true, window }),
        { value: true, count: 0 },
      );
    });
});
