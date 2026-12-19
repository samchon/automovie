import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeRestitution } from "./AutoMovieArchetypeRestitution";

describe("AutoMovieArchetypeRestitution", (): void => {
  test("finds each published measurement by its material pair and speed", (): void => {
    assert.ok(AutoMovieArchetypeRestitution.MEASUREMENTS.length > 0);
    const first = AutoMovieArchetypeRestitution.MEASUREMENTS[0]!;
    const found = AutoMovieArchetypeRestitution.measurement(
      first.material,
      first.against,
      first.speed,
    );
    assert.deepEqual(found, first);
    assert.equal(found!.range[0] <= found!.range[1], true);
  });

  test("returns null for a materially different condition", (): void => {
    const first = AutoMovieArchetypeRestitution.MEASUREMENTS[0]!;
    const other =
      first.material === "steel" ? "glass" : "steel";
    assert.equal(
      AutoMovieArchetypeRestitution.measurement(
        first.material,
        other as typeof first.material,
        first.speed,
      ),
      null,
    );
  });
});
