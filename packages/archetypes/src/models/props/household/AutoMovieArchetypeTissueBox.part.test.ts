import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeTissueBox as TissueBox } from "./AutoMovieArchetypeTissueBox";

test.each([
  [{}, 0.16258, [0.225, 0.052 + 0.04, 0.115]],
  [{ kind: "cube" }, 0.16158, [0.111, 0.124 + 0.04, 0.111]],
] as const)("stands a tissue box of %j with a tissue in its slot", (params, kg, size) =>
  assertObjectPart(TissueBox.part(params), { kg, size }),
);

test("draws the tissue until its lower edge leaves the slot", () =>
  readObjects({ box: TissueBox.part() }, ({ site }) => {
    // The stack fills 0.7 of the 48 mm between two boards of 2 mm.
    const pull: number = 0.052 - (0.002 + 0.7 * 0.048);
    assertTriple(site("box", "pullTip").at, [0, 0.092, 0.0025], "tip in the slot");
    assertTriple(
      site("box", "pullTip", { tissuePull: pull - 1e-9 }).at,
      [0, 0.092 + pull, 0.0025],
      "tip drawn out",
    );
    assert.throws(() => site("box", "pullTip", { tissuePull: pull + 1e-3 }));
    assertTriple(site("box", "mouth", { tissuePull: 0.01 }).at, [0, 0.052, 0], "slot stays");
    // One hand holds each end, and the left one is at +X.
    assertTriple(site("box", "leftGrip").out, [1, 0, 0], "left end");
    assertTriple(site("box", "rightGrip").at, [-0.1125, 0.026, 0], "right end");
  }));
