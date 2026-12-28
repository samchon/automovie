import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHairTie as HairTie } from "./AutoMovieArchetypeHairTie";

test.each(HairTie.CHOICES.kind)(
  "lays a %s flat on y = 0 at its reference size and mass with geared stretch sliders",
  (kind) => {
    const ref = HairTie.REFERENCE[kind];
    const part = HairTie.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [ref.diameter, ref.thickness, ref.diameter],
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["hairWear", "leftStretchGrip", "mouthGrip", "rightStretchGrip", "wristWear"],
    );
  },
);

test("stretches both sides of the loop symmetrically along X", () =>
  readObjects({ tie: HairTie.part({ kind: "elasticBand" }) }, ({ site }) => {
    const leftRest = site("tie", "leftStretchGrip").at;
    const rightRest = site("tie", "rightStretchGrip").at;
    const stretch = HairTie.REFERENCE.elasticBand.stretch;
    assertTriple(
      site("tie", "leftStretchGrip", { stretch }).at,
      [leftRest[0] + stretch, leftRest[1], leftRest[2]],
      "left stretched",
    );
    assertTriple(
      site("tie", "rightStretchGrip", { stretch }).at,
      [rightRest[0] - stretch, rightRest[1], rightRest[2]],
      "right stretched",
    );
  }));
