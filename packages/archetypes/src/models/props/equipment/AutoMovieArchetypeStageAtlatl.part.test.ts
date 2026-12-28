import assert from "node:assert/strict";
import { test } from "vitest";

import { publishedSize } from "../../../internal/authored-measures/publishedSize";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageAtlatl as Atlatl } from "./AutoMovieArchetypeStageAtlatl";

test("stands an atlatl along +Y at its published length and reference mass", () => {
  const part = Atlatl.part();
  const length = publishedSize(Atlatl.BANDS.length!);
  const width = publishedSize(Atlatl.BANDS.width!);
  assertObjectPart(part, {
    kg: Atlatl.REFERENCE.mass!,
    size: [width, length, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["grip", "spur"]);
});

test("places the grip facing -Z near the butt and the spur pointing back along -Y", () => {
  const length = publishedSize(Atlatl.BANDS.length!);
  const gripSetback = publishedSize(Atlatl.BANDS.gripSetback!);
  const spurSetback = publishedSize(Atlatl.BANDS.spurSetback!);
  return readObjects({ atlatl: Atlatl.part() }, ({ site }) => {
    assertTriple(site("atlatl", "grip").at, [0, 0.5 * gripSetback, 0], "grip");
    assertTriple(site("atlatl", "grip").out, [0, 0, -1], "grip out");
    assertTriple(
      site("atlatl", "spur").at,
      [0, length - spurSetback, 0.5 * Atlatl.REFERENCE.thickness! + Atlatl.REFERENCE.spurRise!],
      "spur",
    );
    assertTriple(site("atlatl", "spur").out, [0, -1, 0], "spur out");
  });
});
