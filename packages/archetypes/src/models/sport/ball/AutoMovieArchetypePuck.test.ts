import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePuck } from "./AutoMovieArchetypePuck";

test("slides on the ice at its sliding friction of about 0.05", (): void => {
  // A. Haché, The Physics of Hockey (2002): a puck's sliding friction on ice.
  for (const seed of [1, 2, 3])
    assert.equal(
      requireArchetypeFixture(AutoMovieArchetypePuck.create({}, seed)).body
        .contact?.rolling,
      0.05,
      `seed ${seed}`,
    );
});
