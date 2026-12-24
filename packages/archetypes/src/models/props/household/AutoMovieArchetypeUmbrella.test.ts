import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const LOCATION = {
  file: "src/models/props/household/AutoMovieArchetypeUmbrella.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypeUmbrella", (): void => {
  test("takes BLUNT's model whole: the classic 840 mm long, the exec 955 mm", (): void => {
    for (const [model, length, mass] of [
      ["classic", 0.84, 0.66],
      ["exec", 0.955, 0.91],
    ] satisfies ["classic" | "exec", number, number][]) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeUmbrella.create(
            {
              location: LOCATION,
              model,
              open: false,
              ...ACCESSORY_INPUTS.umbrella,
            },
            2,
          ),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const y = archetypeExtent(reader, "y");
      assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12);
      assert.ok(Math.abs(publication.model.properties!.mass - mass) <= 1e-12);
    }
  });

  test("closes the hand on the 120 mm handle at the authored grip diameter and reports non-positive grip diameters", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeUmbrella.create({
          location: LOCATION,
          model: "classic",
          open: false,
          gripDiameter: 0.035,
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(grip !== undefined);
    assert.equal(grip.aperture, 0.035);
    assert.equal(grip.length, 0.12);
    assert.ok(Math.abs(grip.frame.translation.y - 0.06) <= 1e-12);
    assert.ok(
      Math.abs(archetypeExtent(reader, "x", ["handle"]).size - 0.035) <= 1e-12,
    );
    const faulty = compiler.model.compile(
      AutoMovieArchetypeUmbrella.create({
        location: LOCATION,
        model: "classic",
        open: false,
        gripDiameter: 0,
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ segments }) => segments.includes("gripDiameter")),
    );
  });

  test("furls the ribs on a runner when closed, and opens the canopy's full diameter below the ferrule when open", (): void => {
    const closed = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeUmbrella.create({
          location: LOCATION,
          model: "classic",
          open: false,
          ...ACCESSORY_INPUTS.umbrella,
        }),
      ),
    );
    const runner = closed.model.affordances.find(({ id }) => id === "runner");
    assert.ok(runner !== undefined);
    assert.equal(runner.kind, "slider");
    assert.equal(
      closed.model.affordances.find(({ id }) => id === "canopy"),
      undefined,
    );
    const open = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeUmbrella.create({
          location: LOCATION,
          model: "classic",
          open: true,
          build: { ferrule: 0.05 },
          ...ACCESSORY_INPUTS.umbrella,
        }),
      ),
    );
    const openReader = requireArchetypeFixture(
      compiler.model.prepare(open, { tables: ["extent"], sites: [] }),
    );
    const canopy = open.model.affordances.find(({ id }) => id === "canopy");
    assert.ok(canopy !== undefined);
    assert.equal(canopy.width, 1.2);
    assert.ok(Math.abs(canopy.frame.translation.y - 0.79) <= 1e-12);
    // The axes of two opposite ribs end at the rim, and a corner leans beyond.
    const span = archetypeExtent(openReader, "x", ["rib-2", "rib-6"]).size;
    assert.ok(span >= 1.2 && span <= 1.204, `${span}`);
  });

  test("rests open or furled as one mechanism, whose runner goes the same way between the two", (): void => {
    const resting = (open: boolean) => {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeUmbrella.create({
            location: LOCATION,
            model: "classic",
            open,
            ...ACCESSORY_INPUTS.umbrella,
          }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const travel = publication.model.affordances.find(
        ({ id }) => id === "runner",
      )!.travel!;
      const width = (runner: number): number => {
        const { min, max } = requireArchetypeFixture(
          reader.read({
            type: "extent",
            state: { runner: [runner] },
            parts: ["rib-2", "rib-6"],
            along: { x: 1, y: 0, z: 0 },
          }),
        );
        return max - min;
      };
      return { parts: publication.model.parts.map(({ id }) => id), travel, width };
    };
    const furled = resting(false);
    const open = resting(true);
    assert.deepEqual(open.parts, furled.parts);
    // A closing runner stops 10 micrometres before rib and stretcher line up.
    assert.ok(Math.abs(open.travel - furled.travel) <= 1.1e-5);
    assert.ok(Math.abs(open.width(0) - furled.width(furled.travel)) <= 1e-6);
    assert.ok(open.width(open.travel) < 0.05, `${open.width(open.travel)}`);
  });

  test("takes an umbrella of any size and build from its author", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeUmbrella.create({
          location: LOCATION,
          model: "specimen",
          open: false,
          length: 0.6,
          canopy: 0.7,
          mass: 0.25,
          gripDiameter: 0.025,
          build: { ribs: 6, handle: 0.09 },
        }),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.ok(Math.abs(archetypeExtent(reader, "y").size - 0.6) <= 1e-12);
    assert.ok(Math.abs(publication.model.properties!.mass - 0.25) <= 1e-12);
    assert.equal(
      publication.model.affordances.filter(({ id }) => /^rib\\d+$/.test(id)).length,
      6,
    );
    assert.equal(
      publication.model.affordances.find(({ id }) => id === "grip")?.length,
      0.09,
    );
  });
});
