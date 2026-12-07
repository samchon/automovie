import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import { readProjectileContactStep } from "./readProjectileContactStep";

describe("readProjectileContactStep", () => {
  const span = { start: 1, end: 3 } as IAutoMovieProjectileFirstContact.ISpan;
  const options = { thickness: 0.1 } as IAutoMovieProjectileFirstContact.IOptions;

  test("steps no farther than the thickness at the fastest speed", () => {
    assert.equal(readProjectileContactStep(span, options, 4), 0.025);
  });

  test("steps the whole span when nothing moves or the span is shorter", () => {
    assert.equal(readProjectileContactStep(span, options, 0), 2);
    assert.equal(readProjectileContactStep(span, options, 0.01), 2);
  });
});
