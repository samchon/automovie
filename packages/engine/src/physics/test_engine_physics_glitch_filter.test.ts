import { AutoMovieEnginePhysicalGlitchFilter } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_glitch_filter(): void {
  function step(
    state: AutoMovieEnginePhysicalGlitchFilter.IState,
    value: boolean,
    window: number,
  ): AutoMovieEnginePhysicalGlitchFilter.IState {
    return AutoMovieEnginePhysicalGlitchFilter.advance({
      state,
      value,
      window,
    });
  }
  const once: AutoMovieEnginePhysicalGlitchFilter.IState = step(
    AutoMovieEnginePhysicalGlitchFilter.set(false),
    true,
    2,
  );
  assert.deepEqual(once, { value: false, count: 1 }, "one update");
  assert.deepEqual(
    step(once, true, 2),
    {
    value: true,
    count: 0,
},
    "two updates",
  );
  let glitch: AutoMovieEnginePhysicalGlitchFilter.IState =
    AutoMovieEnginePhysicalGlitchFilter.set(false);
  for (const value of [true, false, true, false, true])
    glitch = step(glitch, value, 2);
  assert.deepEqual(glitch.value, false, "glitch");
  assert.deepEqual(
    step(once, false, 2),
    {
    value: false,
    count: 0,
},
    "agreement",
  );
  for (const window of [0, 1])
    assert.deepEqual(
      step(AutoMovieEnginePhysicalGlitchFilter.set(false), true, window).value,
      true,
      `window ${window}`,
    );
  assert.deepEqual(
    AutoMovieEnginePhysicalGlitchFilter.set(),
    {
    value: false,
    count: 0,
},
    "new",
  );
}
