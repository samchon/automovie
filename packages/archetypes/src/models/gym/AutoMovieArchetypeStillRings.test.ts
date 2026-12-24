import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeStillRings } from "./AutoMovieArchetypeStillRings";

const location = { file: "src/models/gym/AutoMovieArchetypeStillRings.test.ts", line: 12, column: 18 };
const gym = GYM_INPUTS.rings;
/** An author's own low frame for a training hall. */
const low = {
  ...gym, innerHeight: 2.2, suspension: 2.6, spacing: 0.6, diameter: 0.03, opening: 0.2,
  strapLength: 0.5, strapWidth: 0.04, strapThickness: 0.004, cable: 0.01,
  beamLength: 2.8, beamHeight: 0.14, beamDepth: 0.1, post: 0.12,
  footWidth: 0.2, footHeight: 0.1, footDepth: 2, brace: 0.05, braceReach: 0.9, braceHeight: 1.8,
} as const;

describe("AutoMovieArchetypeStillRings", (): void => {
  test("builds the frame at an author's own sizes and hangs both rings from its beam", (): void => {
    const { model, reader, site } = prepareArchetype(AutoMovieArchetypeStillRings.create({ location, ...low }));
    const beam = archetypeExtent(reader, "y", ["beam"]);
    assertNear(beam.low, 4.8, "the pivots' height");
    assertNear(beam.size, 0.14, "beam height");
    assertNear(archetypeExtent(reader, "x", ["beam"]).size, 2.8, "beam length");
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const foot = [`${side}-foot`];
      assertNear(archetypeExtent(reader, "y", foot).low, 0, `${side} foot on the floor`);
      assertNear(archetypeExtent(reader, "y", foot).high, 0.1, `${side} foot height`);
      assertNear(archetypeExtent(reader, "z", foot).size, 2, `${side} foot depth`);
      assertNear(archetypeExtent(reader, "y", [`${side}-post`]).high, beam.low, `${side} post under the beam`);
      assertNear(site(`${side}Grip`).x, sign * 0.3, `${side} ring`);
      assertNear(site(`${side}Grip`).y, 2.2 - 0.015, `${side} grip`);
    }
    assert.equal(model.spans.length, 4);
    assertNear(model.properties!.mass, gym.mass, "mass");
  });

  test("swings one ring sideways and turns it round while the other stays", (): void => {
    for (const [params, seed] of [[gym, 1], [low, undefined]] as const) {
      const { reader, site } = prepareArchetype(AutoMovieArchetypeStillRings.create({ location, ...params }, seed));
      const pivot = site("leftPivot");
      const rest = site("leftGrip");
      const other = site("rightGrip");
      const hang = pivot.y - rest.y;
      const aside = site("leftGrip", { leftSway: [30] });
      assertNear(aside.x, rest.x + hang / 2, "a positive sway goes toward +X");
      assertNear(aside.y, pivot.y - hang * Math.cos(Math.PI / 6), "along its arc");
      const turned = site("leftGrip", { leftTwist: [90] });
      for (const axis of ["x", "y", "z"] as const) assertNear(turned[axis], rest[axis], `the grip stays on ${axis}`);
      assertNear(
        archetypeExtent(reader, "z", ["left-ring"], { leftTwist: [90] }).size,
        archetypeExtent(reader, "x", ["left-ring"]).size,
        "a quarter turn faces the ring sideways",
      );
      assert.deepEqual(site("rightGrip", { leftSway: [30], leftTwist: [90] }), other);
    }
  });

  test("lets a ring swing and sway as far as its author states", (): void => {
    const { joints } = AutoMovieArchetypeStillRings.create({ location, ...low, swing: 60, sway: 25 });
    const { model } = prepareArchetype(AutoMovieArchetypeStillRings.create({ location, ...low, swing: 60, sway: 25 }));
    const size = model.dimensions as Record<string, number>;
    assertNear(size.swing!, 60, "swing");
    assertNear(size.sway!, 25, "sway");
    for (const side of ["left", "right"])
      for (const [id, dimension] of [["Pivot", "swing"], ["Sway", "sway"]]) {
        const joint = joints!.find((one) => one.id === `${side}${id}`)!;
        assert.deepEqual("travel" in joint && joint.travel, { dimension }, joint.id);
      }
    assertArchetypeRefused(
      AutoMovieArchetypeStillRings.create({ location, ...low, swing: 120 }),
      /stays below the beam/,
    );
  });

  test("refuses a ring without a weight", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeStillRings.create({ location, ...low, ringMass: 0 }),
      /One wooden ring/,
    );
  });
});
