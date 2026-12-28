import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_HANDSPIKE";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageTrailHandspike as Handspike } from "./AutoMovieArchetypeStageTrailHandspike";

test("stands a trail handspike on its conical foot at published length and mass", () => {
  const part = Handspike.part();
  assertObjectPart(part, {
    kg: publishedSize(Handspike.BANDS.mass!),
    size: [undefined, publishedSize(Handspike.BANDS.length!), undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places face downward at the foot and grip along the tapered lever", () => {
  const length = FIELD_IMPLEMENTS_HANDSPIKE.length;
  const foot = FIELD_IMPLEMENTS_HANDSPIKE.conical;
  return readObjects({ spike: Handspike.part() }, ({ site }) => {
    assertTriple(site("spike", "face").at, [0, 0, 0], "face");
    assertTriple(site("spike", "face").out, [0, -1, 0], "face out");
    assertTriple(site("spike", "grip").at, [0, foot + 0.5 * (length - foot), 0], "grip");
  });
});
