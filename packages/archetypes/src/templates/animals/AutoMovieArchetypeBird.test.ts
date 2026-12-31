import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBird } from "./AutoMovieArchetypeBird";

test("bird retains mirrored wings, a forward bill and its authored mass", () => {
  const fixture = openPartFixture({ bird: AutoMovieArchetypeBird.part({ length: 0.3, span: 0.67 }) });
  try {
    const left = fixture.port("bird", "leftWingTip").at;
    const right = fixture.port("bird", "rightWingTip").at;
    assert.ok(left[0] > 0 && Math.abs(left[0] + right[0]) <= 1e-9);
    assert.ok(fixture.port("bird", "billTip").at[2] > 0);
    assert.ok(Math.abs(fixture.weigh("bird").mass - 0.35) <= 1e-6);
  } finally {
    fixture.close();
  }
});
