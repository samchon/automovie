import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstraintViolation } from "@automovie/interface";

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
