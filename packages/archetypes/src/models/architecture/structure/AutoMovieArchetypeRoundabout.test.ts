import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";

describe("AutoMovieArchetypeRoundabout", (): void => {
  test("carries every named bar with the disc and keeps their combined mass off the spindle", () => {
    for (const bars of [1, 4, 6]) {
      const ride = prepareArchetype(AutoMovieArchetypeRoundabout.create({
        ...PLAYGROUND_INPUTS.roundabout, bars, detail: bars === 6 ? "high" : "low",
      }));
      const { masses, affordances } = ride.model;
      assert.equal(affordances.filter(({ id }) => /^bar\d+$/.test(id)).length, bars);
      assertNear(archetypeExtent(ride.reader, "y", ["platform"]).low, 0.17, "deck clearance");
      assertNear(masses.spindle!, 55, "fixed spindle");
      let moving = masses.platform!;
      for (let i = 0; i < bars; ++i) {
        const post = `bar${i}Post`;
        assert.ok(masses[post]! > 0, post);
        moving += masses[post]!;
        for (const turn of [-45, 0, 90]) {
          const angle = (turn + i * 360 / bars) * Math.PI / 180;
          const state = { disc: [turn] };
          const grip = ride.site(`bar${i}`, state);
          const x = 1.4 * Math.sin(angle);
          assertTriple([grip.x, grip.y, grip.z], [x, 0.9, 1.4 * Math.cos(angle)], post, 1e-9);
          const width = archetypeExtent(ride.reader, "x", [post], state);
          assertNear((width.low + width.high) / 2, x, post);
        }
      }
      assertNear(moving, 235, "disc with posts");
    }
  });

  test("reports the original bar count and keeps the rotating deck on its spindle", () => {
    for (const bars of [0, -1, 1.5, 0x1_0000_0000]) {
      const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeRoundabout.create({
        ...PLAYGROUND_INPUTS.roundabout, bars,
      }));
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ segments, value }) =>
        [segments.at(-1), value]), [["bars", bars]]);
      const { parts, masses, affordances } = result.value.model;
      assert.deepEqual(parts.map(({ id }) => id).sort(), ["platform", "spindle"]);
      assert.deepEqual(affordances.map(({ id }) => id).sort(), ["disc", "platform"]);
      assertNear(masses.platform!, 235, "disc without posts");
      assertNear(masses.spindle!, 55, "fixed spindle");
    }
  });

  test("keeps the deck mass and disc control when a caller selects a different bar course", () => {
    const inputs = { ...PLAYGROUND_INPUTS.roundabout, mass: 310, discMass: 205, detail: "high" } as const;
    const ride = AutoMovieArchetypeRoundabout.create({ ...inputs, bars: 3 });
    const invalid = AutoMovieArchetypeRoundabout.create({ ...inputs, bars: 1.5 });
    const groups = [
      ...ride.groups!.map((group) => ({ ...group, when: { axis: "rails", option: "triple" } })),
      ...invalid.groups!.map((group) => ({ ...group, when: { axis: "rails", option: "faulty" } })),
    ];
    const select = (value: string): typeof ride => ({
      ...ride,
      draw: { ...ride.draw, choices: { rails: { value, options: { triple: {}, plain: {}, faulty: {} } } } },
      groups,
    });
    for (const value of ["plain", "triple"]) {
      const selected = prepareArchetype(select(value));
      const { masses, affordances, provenance } = selected.model;
      assert.equal(provenance.models.rails, value);
      assertNear(masses.spindle!, 105, "fixed share");
      assertNear(Object.values(masses).reduce((a, b) => a + b, 0), 310, "whole ride");
      const deck = selected.site("platform", { disc: [120] });
      assertTriple([deck.x, deck.y, deck.z], [0, 0.2, 0], "disc axis");
      const grips = affordances.filter(({ id }) => id.startsWith("bar")).map(({ id }) => id);
      if (value === "plain") {
        assert.deepEqual(grips, []);
        assert.deepEqual(Object.keys(masses).sort(), ["platform", "spindle"]);
        assertNear(masses.platform!, 205, "deck alone");
      } else {
        assert.deepEqual(grips.sort(), ["bar0", "bar1", "bar2"]);
        const grip = selected.site("bar2", { disc: [120] });
        assertTriple([grip.x, grip.y, grip.z], [0, 0.9, 1.4], "third grip after one spacing");
        assert.ok(masses.platform! > 0 && masses.platform! < 205);
      }
    }
    const faulty = archetypeFamilyCompiler.model.compile(select("faulty"));
    assert.ok(!faulty.success && faulty.value);
    assert.deepEqual(faulty.errors.map(({ segments, value }) => [segments.at(-1), value]), [["bars", 1.5]]);
    assertNear(faulty.value.model.masses.platform!, 205, "usable deck");
    assertNear(faulty.value.model.masses.spindle!, 105, "usable spindle");
  });

  for (const radius of [0.8, 1.5]) {
    const inputs = { ...PLAYGROUND_INPUTS.roundabout, radius };
    const part = AutoMovieArchetypeRoundabout.part(inputs);

    test(`spins the roundabout's own platform, its top at the roundabout's height (radius ${radius})`, (): void => {
      readPart(part, (roundabout) => {
        assert.ok(Math.abs(roundabout.weigh().mass - inputs.mass) <= 1e-6);
        assert.ok(Math.abs(roundabout.port("platform").at[1] - inputs.height) <= 1e-6);
        const startBar = roundabout.port("bar0").at;
        const turnedBar = roundabout.port("bar0", { disc: 90 }).at;
        assert.ok(Math.hypot(turnedBar[0] - startBar[0], turnedBar[2] - startBar[2]) > 0.5);
      });
    });

    test(`stands its four grab bars a quarter turn apart inside the rim, the first toward +Z (radius ${radius})`, (): void => {
      readPart(part, (roundabout) => {
        for (const k of [0, 1, 2, 3]) {
          const at = roundabout.port(`bar${k}`).at;
          const turn: number = (k * Math.PI) / 2;
          const out: number = Math.hypot(at[0], at[2]);
          assert.ok(out < radius, `bar${k} inside the rim`);
          assert.ok(
            Math.abs(at[0] - out * Math.sin(turn)) <= 1e-6 &&
              Math.abs(at[2] - out * Math.cos(turn)) <= 1e-6,
            `bar${k} heading`,
          );
        }
      });
    });

    test(`preserves dual detail invariance (radius ${radius})`, (): void => {
      assertPartDetail(part, {
        ports: ["platform", "bar0", "bar1"],
        state: { disc: 45 },
        label: `roundabout-${radius}`,
      });
    });
  }
});
