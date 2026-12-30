import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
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

test("requires a fixed tube and a whole number of sliding tubes", () => {
  for (const tubes of [1, 2.5]) {
    assertArchetypeFault(
      AutoMovieArchetypeSelfieStick.create({ ...AutoMovieArchetypeSelfieStick.REFERENCE, tubes }),
      /tube|whole|integer/i,
    );
    refusePart(AutoMovieArchetypeSelfieStick.part({ tubes }), /tube|whole|integer/i);
  }
});

test("requires the stated overlap to remain at full extension", () => {
  const invalid = { tubes: 4, sectionLength: 0.18, overlap: 0.04, extension: 0.45 };
  assertArchetypeFault(
    AutoMovieArchetypeSelfieStick.create({ ...AutoMovieArchetypeSelfieStick.REFERENCE, ...invalid }),
    /overlap/i,
  );
  refusePart(AutoMovieArchetypeSelfieStick.part(invalid), /overlap/i);
});
