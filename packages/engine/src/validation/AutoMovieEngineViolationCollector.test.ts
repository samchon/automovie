import { assert, describe, test } from "../../../../test/src/support/unit";
import { ViolationCollector } from "../internal/validation-diagnostics/ViolationCollector";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";

describe("AutoMovieEngineViolationCollector", (): void => {
  test("is the internal collector under its public name", (): void => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.ok(collector instanceof ViolationCollector);
    assert.equal(
      Object.getPrototypeOf(AutoMovieEngineViolationCollector.prototype),
      ViolationCollector.prototype,
    );
    assert.deepEqual(
      Object.getOwnPropertyNames(AutoMovieEngineViolationCollector.prototype),
      ["constructor"],
    );
  });

  test("files a direction finding as the internal collector does", (): void => {
    const direction = { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 };
    const collector = new AutoMovieEngineViolationCollector();
    collector.direction("velocity", direction, "wind");
    assert.deepEqual(collector.items, [
      {
        kind: "range",
        path: "velocity",
        expected: "wind must have a normalizable length greater than 1e-12",
        value: direction,
        severity: "error",
      },
    ]);
  });
});
