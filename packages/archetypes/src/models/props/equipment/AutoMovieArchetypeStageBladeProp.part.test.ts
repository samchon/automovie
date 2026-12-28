import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageBladeProp as Blade } from "./AutoMovieArchetypeStageBladeProp";

test.each(Blade.KINDS)(
  "stands a %s padded blade at its reference length and mass with expected sites",
  (kind) => {
    const ref = Blade.REFERENCE[kind];
    const part = Blade.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.length, undefined],
      tolerance: 2e-3,
    });
    const expectedSites =
      kind === "foil" || kind === "epee" ? ["grip", "tip"] : ["edge", "grip", "tip"];
    assert.deepEqual(Object.keys(part.sites!).sort(), expectedSites);
  },
);

test("places sabre tip at top and cutting edge facing +Z", () =>
  readObjects({ sabre: Blade.part({ kind: "sabre" }) }, ({ site }) => {
    assertTriple(site("sabre", "tip").at, [0, Blade.REFERENCE.sabre.length, 0], "tip");
    assertTriple(site("sabre", "tip").out, [0, 1, 0], "tip out");
    assertTriple(site("sabre", "edge").out, [0, 0, 1], "edge out");
  }));
