import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageFootwear as Footwear } from "./AutoMovieArchetypeStageFootwear";

test.each(Footwear.KINDS)(
  "stands a stage %s on its sole at its reference mass with all 5 sites",
  (kind) => {
    const part = Footwear.part({ kind });
    assertObjectPart(part, {
      kg: Footwear.REFERENCE[kind].mass!,
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["grip", "leftGrip", "mouth", "rightGrip", "wear"],
    );
  },
);

test("aims pull grip backward and side grips outward", () =>
  readObjects({ shoe: Footwear.part({ kind: "shoe" }) }, ({ site }) => {
    assertTriple(site("shoe", "grip").out, [0, 0, -1], "grip out");
    assertTriple(site("shoe", "leftGrip").out, [1, 0, 0], "leftGrip out");
    assertTriple(site("shoe", "rightGrip").out, [-1, 0, 0], "rightGrip out");
    assertTriple(site("shoe", "mouth").out, [0, 0, -1], "mouth out");
  }));
