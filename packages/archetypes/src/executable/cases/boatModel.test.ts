import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { listArchetypeFaults } from "./internal/listArchetypeFaults";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { requireStatedFaults } from "./internal/requireStatedFaults";

/** How many oars a boat has: each blade feathers on a joint of its own. */
const oarsOf = (boat: IAutoMovieModelPublication): number =>
  boat.model.affordances.filter(({ id }) => id.includes("Feather")).length;

const HULLS = {
  rowboat: ["thamesSkiff", "whitehallSkiff", "whitehall17"],
  canoe: ["prospector16", "discovery169", "spiritII", "minnesotaII"],
} as const;

describe("a boat's catalogue hulls", (): void => {
  for (const [kind, model] of [
    ["rowboat", "prospector16"],
    ["canoe", "whitehall17"],
  ] as const) {
    test(`reports a ${kind} of the ${model} hull, listing its own`, (): void => {
      const result = archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeBoat.create({ kind, model }, 1),
      );
      const faults = requireStatedFaults(result);
      const [finding, ...rest] = faults;
      assert.equal(rest.length, 0);
      assert.ok(finding!.segments.includes("model"));
      assert.equal(finding!.value, model);
      assert.deepEqual(finding!.feasible, {
        kind: "alternatives",
        values: [...HULLS[kind], "specimen"].sort(),
      });
    });
  }

  test("reports a length and a beam of nothing together", (): void => {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeBoat.create({
        kind: "rowboat",
        model: "whitehall17",
        draft: 0.15,
        length: 0,
        beam: 0,
      }),
    );
    const faults = requireStatedFaults(result);
    // What follows from them is told at its own rows.
    assert.deepEqual(
      [...new Set(
        faults
          .filter(({ segments }) => segments.includes("fixed"))
          .map(({ segments }) => segments[segments.length - 1]),
      )].sort(),
      ["beam", "length"],
    );
  });

  for (const [kind, draft] of [
    ["rowboat", 5 * AutoMovieArchetypeUnits.INCH],
    ["canoe", 4 * AutoMovieArchetypeUnits.INCH],
    ["launch", 18 * AutoMovieArchetypeUnits.INCH],
  ] as const)
    test(`stands a ${kind} at its cited draft and reports one that sinks deeper`, (): void => {
      // A canoe's seat height is drawn; any value of its band leaves the draft alone.
      const params = {
        kind,
        ...(kind === "rowboat" && { model: "thamesSkiff" as const }),
        ...(kind === "canoe" && {
          model: "prospector16" as const,
          layup: "fiberglass" as const,
          seatHeight: 8 * AutoMovieArchetypeUnits.INCH,
        }),
      };
      const { affordances, dimensions } = requireArchetypeFixture(
        archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBoat.create(params)),
      ).model;
      assert.ok(Math.abs(dimensions.draft! - draft) < 1e-12);
      // The floorboards lie on the bottom board, whose underside is the keel.
      const { bottom, floor } = AutoMovieArchetypeBoat.SIZES;
      const top = affordances.find(({ id }) => id === "inside")!.frame.translation.y;
      assert.ok(
        Math.abs(top - (bottom + floor.thickness - draft)) < 1e-9,
        `floor top ${top}`,
      );
      // No boat floats with its gunwale under water.
      const sunk = archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeBoat.create({ ...params, draft: 2 }),
      );
      requireDrawnFaults(sunk);
      // The skiff's draft is its designer's. The other two are reference
      // waterlines, so an author states the loaded boat's.
      const loaded = archetypeFamilyCompiler.model.compile(
        AutoMovieArchetypeBoat.create({ ...params, draft: 0.2 }),
      );
      assert.equal(loaded.success, true);
      assert.equal(loaded.value.model.dimensions.draft, 0.2);
      if (kind === "rowboat")
        assert.ok(requireDrawnFaults(loaded).every(({ segments }) => segments.includes("draft")));
      else assert.deepEqual(listArchetypeFaults(loaded), []);
    });

  test("builds the author's own hull and reports one with a size left out", (): void => {
    const own = {
      model: "specimen",
      length: 3.2,
      beam: 1.35,
      depth: 0.5,
      draft: 0.14,
      mass: 48,
    } as const;
    const rowboat = requireArchetypeFixture(
      archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBoat.create({ ...own, kind: "rowboat" })),
    ).model.dimensions;
    assert.deepEqual(
      [rowboat.length, rowboat.beam, rowboat.depth, rowboat.draft, rowboat.mass],
      [3.2, 1.35, 0.5, 0.14, 48],
    );
    const canoe = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeBoat.create({
        ...own, kind: "canoe", length: 4.9, beam: 0.9, endHeight: 0.6, seatHeight: 0.2,
      }),
    );
    assert.ok(canoe.success, JSON.stringify(canoe));
    const { mass: _mass, ...unweighed } = own;
    const faulty = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeBoat.create({ ...unweighed, kind: "rowboat" }),
    );
    const faults = requireStatedFaults(faulty);
    assert.ok(faults.every(({ segments }) => segments.includes("mass")));
  });

  test("builds a boat that has no name from what it has", (): void => {
    const own = { kind: "own", length: 6, beam: 1.6, depth: 0.6, draft: 0.2, mass: 180 } as const;
    for (const [params, seats, oars] of [
      [{ ...own, name: "faering", form: { stern: "sharp", rowing: "sculls" }, endHeight: 0.8 }, 3, 2],
      [{ ...own, name: "square canoe", form: { stern: "transom", rowing: "paddles" }, seatHeight: 0.25 }, 2, 0],
      [{ ...own, name: "whaleboat", form: { stern: "sharp", rowing: "sweeps" }, length: 9, beam: 2.2, depth: 0.9, endHeight: 1.2, thwarts: 3 }, 3, 6],
    ] as const) {
      const boat = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBoat.create(params)));
      assert.equal(
        boat.model.affordances.filter(({ id }) => /^(thwart|sternSeat)/.test(id)).length,
        seats,
        params.name,
      );
      assert.equal(oarsOf(boat), oars, params.name);
    }
  });

  test("reports the choices a kind does not have", (): void => {
    for (const params of [
      { kind: "launch", model: "thamesSkiff" },
      { kind: "rowboat", model: "thamesSkiff", layup: "blueSteel" },
      { kind: "rowboat", model: "thamesSkiff", thwarts: 5 },
      { kind: "canoe", model: "spiritII", layup: "flexCore", oars: "fitted" },
    ] as const)
      requireDrawnFaults(
        archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBoat.create({ ...params }, 1)),
        JSON.stringify(params),
      );
  });

  test("seats a launch by its count, with an oar a side at every thwart or none", (): void => {
    for (const [thwarts, oars, count] of [
      [5, "fitted", 10],
      [4, "fitted", 8],
      [3, "none", 0],
    ] as const) {
      const publication = requireArchetypeFixture(
        archetypeFamilyCompiler.model.compile(
          AutoMovieArchetypeBoat.create({ kind: "launch", thwarts, oars }),
        ),
      );
      assert.equal(
        publication.model.affordances.filter(({ id }) => id.startsWith("thwart")).length,
        thwarts,
      );
      assert.equal(oarsOf(publication), count);
    }
  });

  test("records the named hull", (): void => {
    const hull = (params: Omit<AutoMovieArchetypeBoat.INamedParams, "location">) =>
      requireArchetypeFixture(
        archetypeFamilyCompiler.model.compile(
          AutoMovieArchetypeBoat.create(
            {
              measurements: WATERCRAFT_INPUTS.boatMeasurements,
              ...params,
            },
            1,
          ),
        ),
      ).model.provenance.models["model"];
    assert.equal(hull({ kind: "rowboat", model: "whitehall17" }), "whitehall17");
    assert.equal(hull({ kind: "canoe", model: "spiritII" }), "spiritII");
    assert.equal(hull({ kind: "launch" }), undefined);
  });

  // Selway-Fisher's page of the 14 ft Thames skiff and Wenonah's of the Spirit II, inches and pounds.
  for (const [params, length, beam, depth, ends, mass] of [
    [{ kind: "rowboat", model: "thamesSkiff" }, 168, 50, 18, 18, 85],
    [{ kind: "canoe", model: "spiritII", layup: "superLite" }, 204, 35, 14, 22, 36.5],
  ] as const)
    test(`the hull of a ${params.model} has its maker's sizes`, (): void => {
      const { reader, model } = prepareArchetype(
        AutoMovieArchetypeBoat.create(params, 1), { tables: ["extent"], sites: [] },
      );
      const bottom = archetypeExtent(reader, "y", ["bottom"]).low;
      const rail = archetypeExtent(reader, "y", ["gunwale"]);
      for (const [name, size, figure] of [
        ["length", archetypeExtent(reader, "z", ["bottom"]).size, length],
        ["beam", archetypeExtent(reader, "x", ["bottom"]).size, beam],
        // The rail's axis lies on the side's edge.
        ["depth", (rail.low + rail.high) / 2 - bottom, depth],
        ["ends", archetypeExtent(reader, "y", ["side-left"]).size, ends],
      ] as const)
        assert.ok(Math.abs(size - figure * 0.0254) <= 1e-9, `${name}: ${size}`);
      assert.ok(Math.abs(model.properties!.mass - mass * 0.45359237) <= 1e-9);
    });

  test("gives a rowboat two oars, and a canoe none", (): void => {
    for (const [kind, count] of [["rowboat", 2], ["canoe", 0]] as const)
      assert.equal(
        oarsOf(requireArchetypeFixture(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeBoat.create(
          { kind, measurements: WATERCRAFT_INPUTS.boatMeasurements },
          1,
        )))),
        count,
        kind,
      );
  });
});
