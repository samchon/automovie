import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHandoff } from "@automovie/interface";

import { hasPhysicalHandoff } from "./hasPhysicalHandoff";

describe("hasPhysicalHandoff", () => {
  const handoff = {} as IAutoMoviePhysicalHandoff;

  test("finds any declared handoff", () => {
    assert.equal(hasPhysicalHandoff([undefined, handoff]), true);
  });

  test("finds none in absent, empty or unset transitions", () => {
    assert.equal(hasPhysicalHandoff(undefined), false);
    assert.equal(hasPhysicalHandoff([]), false);
    assert.equal(hasPhysicalHandoff([undefined, undefined]), false);
  });
});
