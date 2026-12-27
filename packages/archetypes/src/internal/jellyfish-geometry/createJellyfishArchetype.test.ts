import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeJellyfish as Jellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

test("draws the oral arms inside their original reach while the bell contracts", () => {
  const pair = assertDetailSelection((options) => Jellyfish.create({
    ...Jellyfish.REFERENCE, ...options,
  }, 7), "mouthArm1", [{ contraction: [1] }]);
  assert.deepEqual([...pair.drawn].sort(), [1, 2, 3, 4].flatMap((arm) =>
    ["", "Link2", "Link3"].map((link) => `mouthArm${arm}${link}`)).sort());
  assert.deepEqual(pair.extent("bell").base, pair.extent("bell").detailed);
});
