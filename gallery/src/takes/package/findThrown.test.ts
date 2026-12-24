import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findThrown } from "./findThrown";

describe("findThrown", (): void => {
  test("an exception becomes a finding that names its subject and what was read", (): void => {
    const error: Error = new Error("no frame");
    const found = findThrown(error, "cart", "track");
    assert.equal(found.severity, "error");
    assert.equal(found.path, "track");
    assert.equal(found.reason, "no frame");
    assert.equal(found.location?.subject, "cart");
    assert.equal("value" in found ? found.value : undefined, error.stack);
  });

  test("a thrown value that is no Error is told with the reading it interrupted", (): void => {
    const found = findThrown("late", "cart", "track");
    assert.equal(found.reason, "A non-Error string was thrown while reading track of cart: late");
  });

  test("an archetype's own finding keeps its words and gains the subject", (): void => {
    const thrown: IAutoMovieArchetypeError = {
      domain: "archetype", kind: "affordance", severity: "error", archetype: "createCart",
      path: "affordances", axis: "affordances", value: "seat", expected: "a named model affordance",
      feasible: { kind: "alternatives", values: ["bed"] },
      reason: "Unknown createCart affordance seat.", fix: "Select a published affordance.",
    };
    assert.deepEqual(findThrown(thrown, "cart", "track"), { ...thrown, location: { subject: "cart" } });
  });
});
