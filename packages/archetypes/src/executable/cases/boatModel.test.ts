import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readRunningGear } from "../../internal/test/archetypes/readRunningGear";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { requireStatedFaults } from "./internal/requireStatedFaults";

const location = {
  file: "src/executable/cases/boatModel.test.ts",
  line: 9,
  column: 18,
} as const;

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
      const result = compiler.model.compile(
        AutoMovieArchetypeBoat.create({ location, kind, model }, 1),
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
    const result = compiler.model.compile(
      AutoMovieArchetypeBoat.create({
        location,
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
    ["rowboat", 5 * 0.0254],
    ["canoe", 4 * 0.0254],
    ["launch", 18 * 0.0254],
  ] as const)
    test(`stands a ${kind} at its cited draft and reports one that sinks deeper`, (): void => {
      // A canoe's seat height is drawn; any value of its band leaves the draft alone.
      const params = {
        location,
        kind,
        ...(kind === "rowboat" && { model: "thamesSkiff" as const }),
        ...(kind === "canoe" && {
          model: "prospector16" as const,
          layup: "fiberglass" as const,
          seatHeight: 8 * 0.0254,
        }),
      };
      const { affordances, dimensions } = requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeBoat.create(params)),
      ).model;
      assert.ok(Math.abs(dimensions.draft! - draft) < 1e-12);
      // The floorboards lie on the bottom board, whose underside is the keel.
      const { bottom, floor } = AutoMovieArchetypeBoat.SIZES;
      const top = affordances.find(({ id }) => id === "floor")!.frame.translation.y;
      assert.ok(
        Math.abs(top - (bottom + floor.thickness - draft)) < 1e-9,
        `floor top ${top}`,
      );
      // No boat floats with its gunwale under water.
      const sunk = compiler.model.compile(
        AutoMovieArchetypeBoat.create({ ...params, draft: 2 }),
      );
      requireDrawnFaults(sunk);
      // The skiff's draft is its designer's. The other two are reference
      // waterlines, so an author states the loaded boat's.
      const loaded = compiler.model.compile(
        AutoMovieArchetypeBoat.create({ ...params, draft: 0.2 }),
      );
      assert.equal(loaded.success, kind !== "rowboat");
      if (loaded.success) assert.equal(loaded.value.model.dimensions.draft, 0.2);
      else assert.ok(loaded.errors.every(({ segments }) => segments.includes("draft")));
    });

  test("builds the author's own hull and reports one with a size left out", (): void => {
    const own = {
      location,
      model: "specimen",
      length: 3.2,
      beam: 1.35,
      depth: 0.5,
      draft: 0.14,
      mass: 48,
    } as const;
    const rowboat = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeBoat.create({ ...own, kind: "rowboat" })),
    ).model.dimensions;
    assert.deepEqual(
      [rowboat.length, rowboat.beam, rowboat.depth, rowboat.draft, rowboat.mass],
      [3.2, 1.35, 0.5, 0.14, 48],
    );
    const canoe = compiler.model.compile(
      AutoMovieArchetypeBoat.create({
        ...own, kind: "canoe", length: 4.9, beam: 0.9, endHeight: 0.6, seatHeight: 0.2,
      }),
    );
    assert.ok(canoe.success, JSON.stringify(canoe));
    const { mass: _mass, ...unweighed } = own;
    const faulty = compiler.model.compile(
      AutoMovieArchetypeBoat.create({ ...unweighed, kind: "rowboat" }),
    );
    const faults = requireStatedFaults(faulty);
    assert.ok(faults.every(({ segments }) => segments.includes("mass")));
  });

  test("builds a boat that has no name from what it has", (): void => {
    const own = { location, kind: "own", length: 6, beam: 1.6, depth: 0.6, draft: 0.2, mass: 180 } as const;
    for (const [params, seats, rowers] of [
      [{ ...own, name: "faering", form: { stern: "sharp", rowing: "sculls" }, endHeight: 0.8 }, 3, 1],
      [{ ...own, name: "square canoe", form: { stern: "transom", rowing: "paddles" }, seatHeight: 0.25 }, 2, undefined],
      [{ ...own, name: "whaleboat", form: { stern: "sharp", rowing: "sweeps" }, length: 9, beam: 2.2, depth: 0.9, endHeight: 1.2, thwarts: 3 }, 3, 6],
    ] as const) {
      const boat = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeBoat.create(params)));
      assert.equal(
        boat.model.affordances.filter(({ id }) => /^(thwart|sternSeat)/.test(id)).length,
        seats,
        params.name,
      );
      const gear = readRunningGear(compiler, boat);
      assert.equal(gear.type, "hull");
      assert.equal(gear.rowers?.length, rowers, params.name);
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
        compiler.model.compile(AutoMovieArchetypeBoat.create({ location, ...params }, 1)),
        JSON.stringify(params),
      );
  });

  test("seats a launch by its count, with an oar a side at every thwart or none", (): void => {
    for (const [thwarts, oars, rowers] of [
      [5, "fitted", 10],
      [4, "fitted", 8],
      [3, "none", undefined],
    ] as const) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeBoat.create({ location, kind: "launch", thwarts, oars }),
        ),
      );
      assert.equal(
        publication.model.affordances.filter(({ id }) => id.startsWith("thwart")).length,
        thwarts,
      );
      const gear = readRunningGear(compiler, publication);
      assert.equal(gear.type, "hull");
      assert.equal(gear.rowers?.length, rowers);
      assert.ok(gear.rowers?.every((row) => row.oars.length === 1) ?? true);
    }
  });

  test("records the named hull", (): void => {
    const hull = (params: Omit<AutoMovieArchetypeBoat.INamedParams, "location">) =>
      requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeBoat.create(
            {
              location,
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

  for (const kind of ["rowboat", "canoe"] as const)
    test(`draws each ${kind} as one read hull whole, over 200 seeds`, (): void => {
      const named = new Map<string, unknown>();
      const drawn = new Set<string>();
      for (let seed: number = 0; seed < 200; ++seed) {
        const boat = requireArchetypeFixture(
          compiler.model.compile(
            AutoMovieArchetypeBoat.create(
              {
                location,
                kind,
                measurements: WATERCRAFT_INPUTS.boatMeasurements,
              },
              seed,
            ),
          ),
        ).model;
        const model = boat.provenance.models[
          "model"
        ] as AutoMovieArchetypeBoat.Model;
        const layup = boat.provenance.models["layup"] as
          | AutoMovieArchetypeBoat.Layup
          | undefined;
        const key: string = `${model}/${layup ?? ""}`;
        if (!named.has(key))
          named.set(
            key,
            requireArchetypeFixture(
              compiler.model.compile(
                AutoMovieArchetypeBoat.create({
                  location,
                  kind,
                  model,
                  measurements: WATERCRAFT_INPUTS.boatMeasurements,
                  ...(layup === undefined ? {} : { layup }),
                  ...(kind === "canoe"
                    ? { seatHeight: boat.dimensions.seatHeight }
                    : {}),
                }),
              ),
            ).model.dimensions,
          );
        const { length, beam, depth, mass } = boat.dimensions;
        const whole = named.get(key) as typeof boat.dimensions;
        assert.deepEqual(
          [length, beam, depth, mass],
          [whole.length, whole.beam, whole.depth, whole.mass],
          `seed ${seed}: ${key}`,
        );
        drawn.add(model);
      }
      assert.deepEqual([...drawn].sort(), [...HULLS[kind]].sort());
    });

  test("gives a rowboat one rower with two oars, and a canoe none", (): void => {
    const sheet = (kind: AutoMovieArchetypeBoat.Kind) => {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypeBoat.create(
            {
              location,
              kind,
              measurements: WATERCRAFT_INPUTS.boatMeasurements,
            },
            1,
          ),
        ),
      );
      return readRunningGear(compiler, publication);
    };
    const rowboat = sheet("rowboat");
    assert.equal(rowboat.type, "hull");
    assert.deepEqual(
      rowboat.rowers?.map(({ oars }) => oars.length),
      [2],
    );
    const canoe = sheet("canoe");
    assert.equal(canoe.type, "hull");
    assert.equal(canoe.rowers, undefined);
  });
});
