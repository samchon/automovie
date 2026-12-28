import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSelfieStick } from "./AutoMovieArchetypeSelfieStick";

test("extends across its telescoping tubes and refuses a non-positive extension", (): void => {
  const { REFERENCE } = AutoMovieArchetypeSelfieStick;
  const fixture = openPartFixture({
    stick: AutoMovieArchetypeSelfieStick.part({ extension: REFERENCE.extension }),
  });
  try {
    const rest = fixture.extent("stick");
    assert.ok(rest.max.y - rest.min.y > REFERENCE.gripLength);
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeSelfieStick.part({ extension: -0.1 }), /range|extension|order|must/i);
});
