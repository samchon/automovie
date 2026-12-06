import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateFrame } from "./validateFrame";

describe("validateFrame", (): void => {
  test("admits a unit rotation and reports a non-unit one at its rotation path", (): void => {
    const out = new AutoMovieEngineViolationCollector();
    validateFrame({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, "$f", "hand", out);
    assert.equal(out.items.length, 0);
    validateFrame({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } }, "$f", "hand", out);
    assert.deepEqual(out.items.map(({ kind, path }) => [kind, path]), [["range", "$f.rotation"]]);
  });
});
