import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as AutoMovieGeometryRefusalOperations from "./AutoMovieGeometryRefusalOperations";

describe("Common refusals", (): void => {
  test("a service without a body refuses with its name and never returns a value", (): void => {
    const result = AutoMovieGeometryRefusalOperations.unwritten("solvePose", { start: 1, bodies: [] });
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    const [error] = result.errors;
    assert.equal(error?.producer, "solvePose");
    assert.equal(error?.kind, "unsupported");
    assert.equal(error?.severity, "error");
    assert.match(error?.reason ?? "", /^solvePose is not implemented yet\./);
    assert.match(error?.reason ?? "", /bodies, start/);
  });

  test("two services refuse apart, each under its own name", (): void => {
    const producers = ["resolveTimes", "boundMotion"].map(
      (name) => AutoMovieGeometryRefusalOperations.unwritten(name, {}).errors[0]?.producer,
    );
    assert.deepEqual(producers, ["resolveTimes", "boundMotion"]);
  });
});
