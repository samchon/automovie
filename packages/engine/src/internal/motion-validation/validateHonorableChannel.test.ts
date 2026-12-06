import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateHonorableChannel } from "./validateHonorableChannel";

describe("validateHonorableChannel", (): void => {
  test("a node channel is honored", (): void => {
    const found: IAutoMovieConstraintViolation[] = [];
    validateHonorableChannel({ kind: "node", node: "n", path: "rotation" }, "$c", found);
    assert.deepEqual(found, []);
  });

  test("a pointer channel is one type error at its kind", (): void => {
    const found: IAutoMovieConstraintViolation[] = [];
    validateHonorableChannel({ kind: "pointer", pointer: "/p", valueType: "scalar" }, "$c", found);
    assert.deepEqual(found.map((v) => [v.kind, v.path, v.value, v.severity]), [
      ["type", "$c.kind", "pointer", "error"],
    ]);
  });
});
