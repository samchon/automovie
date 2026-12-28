import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDressGlove as Glove } from "./AutoMovieArchetypeDressGlove";

test.each(Glove.CHOICES.kind)(
  "stands a %s dress glove on its cuff at its reference height and mass",
  (kind) => {
    const ref = Glove.REFERENCE[kind];
    const part = Glove.part({ kind, side: "right" });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.cuffLength + ref.handLength, ref.palmDepth],
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["cuffMouth", "cuffPull", "indexTipPull", "middleTipPull", "wear"],
    );
  },
);

test("mirrors left and right gloves along X", () =>
  readObjects(
    {
      left: Glove.part({ kind: "leather", side: "left" }),
      right: Glove.part({ kind: "leather", side: "right" }),
    },
    ({ site }) => {
      assertTriple(site("left", "cuffMouth").out, [0, -1, 0], "cuffMouth out");
      assert.ok(site("left", "indexTipPull").at[0] < 0, "left index lies toward -X");
      assert.ok(site("right", "indexTipPull").at[0] > 0, "right index lies toward +X");
    },
  ));
