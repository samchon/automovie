import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateTransformScalars } from "./validateTransformScalars";

describe("validateTransformScalars", (): void => {
  test("admits a unit rotation with positive scale", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateTransformScalars({
      transform: { translation: { x: 9, y: -9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 2, z: 0.5 } },
      path: "$t",
      label: "node",
      collector,
    });
    assert.deepEqual(collector.items, []);
  });

  test("reports a non-unit rotation and each non-positive scale axis", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    validateTransformScalars({
      transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 }, scale: { x: 0, y: 1, z: -1 } },
      path: "$t",
      label: "node",
      collector,
    });
    assert.deepEqual(collector.items.map(({ kind, path }) => [kind, path]), [
      ["range", "$t.rotation"],
      ["range", "$t.scale.x"],
      ["range", "$t.scale.z"],
    ]);
  });
});
