import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineViolationCollector as InternalAutoMovieEngineViolationCollector } from "../internal/validation-diagnostics/AutoMovieEngineViolationCollector";
import { AutoMovieEngineViolationCollector } from "./AutoMovieEngineViolationCollector";

describe("AutoMovieEngineViolationCollector", (): void => {
  test("is the internal collector itself, under its public name", (): void => {
    assert.equal(AutoMovieEngineViolationCollector, InternalAutoMovieEngineViolationCollector);
    assert.equal(AutoMovieEngineViolationCollector.name, "AutoMovieEngineViolationCollector");
    assert.ok(
      new InternalAutoMovieEngineViolationCollector() instanceof AutoMovieEngineViolationCollector,
    );
  });
});
