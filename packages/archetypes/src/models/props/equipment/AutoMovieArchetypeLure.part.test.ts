import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLure as Lure } from "./AutoMovieArchetypeLure";

const ref = Lure.REFERENCE;

test("declares the fishing lure with swinging hooks and eye at +Z", () => {
  const part = Lure.part();
  const minY: number =
    -Lure.BUILD.hangs.frontHook.down * ref.thickness - 0.35 * ref.length - 0.05 * ref.thickness;
  assertObjectPart(part, {
    kg: ref.mass,
    size: [undefined, undefined, ref.length],
    foot: minY,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.controls!).sort(), ["frontHook", "rearHook"]);
  readObjects({ lure: part }, ({ site }) => {
    assertTriple(site("lure", "eye").at, [0, 0, 0.5 * ref.length], "eye");
    assertTriple(site("lure", "eye").out, [0, 0, 1], "eye forward");
  });
});
