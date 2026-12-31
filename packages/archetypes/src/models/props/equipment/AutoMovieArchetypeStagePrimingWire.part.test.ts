import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";

test("stands a priming wire along +Y with its ring at the foot and point on top", () => {
  const part = AutoMovieArchetypeStagePrimingWire.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeStagePrimingWire.REFERENCE.mass!,
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places grip across the ring and face at the sharpened tip", () =>
  readObjects(
    { wire: AutoMovieArchetypeStagePrimingWire.part({ length: 0.28, ring: 0.03, wire: 0.004 }) },
    ({ site }) => {
      assertTriple(site("wire", "grip").at, [0, 0.015, 0], "grip");
      assertTriple(site("wire", "grip").out, [1, 0, 0], "grip out");
      assertTriple(site("wire", "face").at, [0, 0.28, 0], "face");
      assertTriple(site("wire", "face").out, [0, 1, 0], "face out");
    },
  ));
