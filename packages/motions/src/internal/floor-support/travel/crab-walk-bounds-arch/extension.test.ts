import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAngleRange, IAutoMovieJointConstraint } from "@automovie/interface";

import { extension } from "./extension";

describe("extension", () => {
  function joint(flexion: IAutoMovieAngleRange | null): { constraint: IAutoMovieJointConstraint } {
    return { constraint: { flexion, abduction: null, twist: null } };
  }

  test("reads the extension range as the negated flexion minimum, in degrees", () => {
    assert.equal(extension(joint({ min: -30, max: 120 })), 30);
  });

  test("reads zero for a joint that cannot extend past neutral", () => {
    assert.equal(extension(joint({ min: 5, max: 150 })), 0);
    assert.equal(extension(joint({ min: 0, max: 150 })), 0);
  });

  test("reads zero for a missing bone, constraint or flexion range", () => {
    assert.equal(extension(undefined), 0);
    assert.equal(extension({ constraint: null }), 0);
    assert.equal(extension(joint(null)), 0);
  });
});
