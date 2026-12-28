import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageSpongeRammer as Rammer } from "./AutoMovieArchetypeStageSpongeRammer";

test("stands a 6-pdr sponge and rammer at its published length and mass", () => {
  const part = Rammer.part();
  assertObjectPart(part, {
    kg: publishedSize(Rammer.BANDS.mass!),
    size: [undefined, publishedSize(Rammer.BANDS.length!), undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip", "rammer", "sponge", "tip"]);
});

test("coincides face/rammer at the bottom and tip/sponge at the top", () => {
  const length = publishedSize(Rammer.BANDS.length!);
  return readObjects({ rammer: Rammer.part() }, ({ site }) => {
    assertTriple(site("rammer", "face").at, [0, 0, 0], "face");
    assertTriple(site("rammer", "rammer").at, [0, 0, 0], "rammer");
    assertTriple(site("rammer", "face").out, [0, -1, 0], "face out");
    assertTriple(site("rammer", "tip").at, [0, length, 0], "tip");
    assertTriple(site("rammer", "sponge").at, [0, length, 0], "sponge");
    assertTriple(site("rammer", "tip").out, [0, 1, 0], "tip out");
  });
});
