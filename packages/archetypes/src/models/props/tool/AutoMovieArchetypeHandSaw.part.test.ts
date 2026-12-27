import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHandSaw as HandSaw } from "./AutoMovieArchetypeHandSaw";

test("reaches from the heel to the point at the stated length", () => {
  // The grip of 120 x 35 mm lies 45 mm over the heel, leant by the line to the teeth.
  const lean: number = Math.atan(0.1 / 0.615);
  const foot: number = 0.045 - 0.06 * Math.sin(lean) - 0.0175 * Math.cos(lean);
  assertObjectPart(HandSaw.part(), {
    kg: 0.425,
    size: [0.035, 0.615 - foot, undefined],
    foot,
  });
});

test("pushes the fist along the line to the middle of the teeth", () =>
  readObjects({ saw: HandSaw.part({ length: 0.5, blade: 0.4, bladeWidth: 0.08 }) }, ({ site }) => {
    const { at, along } = site("saw", "grip");
    const teeth = site("saw", "face");
    assertTriple(teeth.at, [0, 0.3, 0.04], "teeth");
    assertTriple(teeth.out, [0, 0, 1], "the way they cut");
    assertTriple(at, [0, 0.05, 0], "grip");
    const reach: number = Math.hypot(teeth.at[1] - at[1], teeth.at[2] - at[2]);
    // The bar lies square to that line.
    assertTriple(
      [along[0], (along[1] * 0.25 + along[2] * 0.04) / reach, Math.hypot(along[1], along[2])],
      [0, 0, 1],
      "bar",
    );
  }));
