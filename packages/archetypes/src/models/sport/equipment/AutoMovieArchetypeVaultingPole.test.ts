import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeVaultingPole } from "./AutoMovieArchetypeVaultingPole";

test("locates both hands from the upper hold and the stated distance between them", () => {
  for (const [length, hold, spacing] of [[3.9, 0.1, 0.45], [4.2, 0.2, 0.55]] as const) {
    const { site, affordance } = prepareArchetype(AutoMovieArchetypeVaultingPole.create({
      length, hold, spacing, handLength: 0.12, diameter: 0.03, mass: 1.5,
      bend: { shortest: 0.8, longest: 0.5 },
    }, 1));
    assertNear(site("tip").y, 0, "plant");
    assertNear(site("topGrip").y, length - hold - 0.06, "upper hand");
    assertNear(site("lowerGrip").y, length - hold - 0.06 - spacing, "lower hand");
    for (const hand of ["topGrip", "lowerGrip"] as const) {
      assertNear(affordance(hand).aperture!, 0.03, "shaft diameter");
      assertNear(affordance(hand).length!, 0.12, "hand width");
    }
    assertNear(affordance("shaftGrip").length!, length, "whole pole");
  }
});
