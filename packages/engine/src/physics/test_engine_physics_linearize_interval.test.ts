import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_linearize_interval(): void {
  const bounded = AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0, 3);
  assert.deepEqual(bounded(5)(4), [0, 1], "above");
  assert.deepEqual(bounded(-1)(0.5), [0.5, 0], "below");
  assert.deepEqual(bounded(1)(9), [0, 0], "inside");
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(2, 2)(2)(7),
    [5, 0],
    "equality",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(undefined, 3)(5)(4),
    [1],
    "only maximum",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0, undefined)(-1)(0.5),
    [0.5],
    "only minimum",
  );
  const delta: number = 1e-4;
  for (const value of [-1e-6, 1e-6]) {
    const model: (probe: number) => number[] =
      AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0, 0)(value);
    const before: number[] = model(value);
    const after: number[] = model(value + delta);
    const derivative: number[] = after.map(
      (entry: number, index: number): number =>
        (entry - before[index]!) / delta,
    );
    assert.ok(Math.abs(derivative[0]! + derivative[1]! - 1) < 1e-12, "equality derivative");
  }
  for (const value of [0, 0.5, 1]) {
    const model: (probe: number) => number[] =
      AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0, 1)(value);
    assert.deepEqual(model(value - delta), [0, 0], "slack before");
    assert.deepEqual(model(value + delta), [0, 0], "slack after");
  }
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0)(-1e-6)(delta),
    [delta],
    "violated lower",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(undefined, 0)(1e-6)(-delta),
    [-delta],
    "violated upper",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.prepareLinearizePhysicalInterval(0, 1e-6)(-delta)(delta),
    [delta, 0],
    "narrow",
  );
}
