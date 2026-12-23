import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeClimbingRope } from "./AutoMovieArchetypeClimbingRope";

const location = { file: "src/models/gym/AutoMovieArchetypeClimbingRope.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.climbingRope;
/** An author's own thin rope under a high ceiling. */
const thin = { anchor: 7.2, length: 6.5, diameter: 0.028, mass: 5 } as const;

describe("AutoMovieArchetypeClimbingRope", (): void => {
  test("hangs a rope of any size from its anchor, held anywhere along its line", (): void => {
    for (const params of [gym, thin]) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeClimbingRope.create({ location, ...params }),
      );
      const rope = archetypeExtent(reader, "y", ["rope"]);
      assertNear(rope.high, params.anchor, "at the anchor");
      assertNear(rope.low, params.anchor - params.length, "the free end");
      assertNear(site("line").y, params.anchor - params.length / 2, "the middle");
      assertNear(affordance("line").length!, params.length, "held over its whole length");
      assertNear(model.properties!.mass, params.mass, "mass");
    }
  });

  test("swings to and fro and sideways about its anchor", (): void => {
    for (const params of [gym, thin]) {
      const { site } = prepareArchetype(AutoMovieArchetypeClimbingRope.create({ location, ...params }));
      const half = params.length / 2;
      const forward = site("line", { swing: [30] });
      assertNear(forward.y, params.anchor - half * Math.cos(Math.PI / 6), "swing height");
      assertNear(forward.z, -half / 2, "a positive swing goes toward -Z");
      const aside = site("line", { sway: [30] });
      assertNear(aside.y, params.anchor - half * Math.cos(Math.PI / 6), "sway height");
      assertNear(aside.x, half / 2, "a positive sway goes toward +X");
    }
  });

  test("lays what does not hang on the floor and keeps the rope's whole length", (): void => {
    const declaration = AutoMovieArchetypeClimbingRope.create({ location, ...gym, length: 6.5 });
    assert.equal(declaration.joints!.length, 0);
    const { reader, affordance } = prepareArchetype(declaration);
    const radius = gym.diameter / 2;
    const hung = archetypeExtent(reader, "y", ["rope"]);
    const tail = archetypeExtent(reader, "z", ["tail"]);
    assertNear(hung.low, radius, "it meets the tail's axis");
    assertNear(archetypeExtent(reader, "y", ["tail"]).low, 0, "the tail lies on the floor");
    assertNear(tail.low, 0, "from under the anchor");
    assertNear(hung.size + tail.size, 6.5, "hanging and lying");
    assertNear(affordance("line").length!, hung.size, "held where it hangs");
  });

  test("refuses a rope without a length", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeClimbingRope.create({ location, ...gym, length: 0 }),
      /Measured length of the installed apparatus/,
    );
  });
});
