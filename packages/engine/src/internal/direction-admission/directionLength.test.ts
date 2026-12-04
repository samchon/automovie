import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../../validation/AutoMovieEngineViolationCollector";
import { directionLength } from "./directionLength";

test("accepts representable norms strictly beyond the direction threshold", () => {
  assert.equal(directionLength({ x: 1e-12, y: 0, z: 0 }), null);
  assert.equal(directionLength({ x: -2e-12, y: 0, z: 0 }), 2e-12);
  assert.equal(directionLength({ x: 3, y: -4, z: 0 }), 5);
});

test("rejects overflow and keeps the same diagnostic through the public collector", () => {
  const direction = { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 };
  assert.equal(directionLength(direction), null);
  const collector = new AutoMovieEngineViolationCollector();
  collector.direction("velocity", direction, "wind");
  assert.deepEqual(
    collector.items.map(({ kind, path, expected }) => [kind, path, expected]),
    [["range", "velocity", "wind must have a normalizable length greater than 1e-12"]],
  );
});
