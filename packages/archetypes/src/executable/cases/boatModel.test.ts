import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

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
    test(`refuses a ${kind} of the ${model} hull, listing its own`, (): void => {
      const result = compiler.model.compile(
        AutoMovieArchetypeBoat.create({ location, kind, model }, 1),
      );
      assert.ok(!result.success, "admitted");
      const [finding, ...rest] = result.errors;
      assert.equal(rest.length, 0);
      assert.ok(finding!.segments.includes("model"));
      assert.equal(finding!.value, model);
      assert.deepEqual(finding!.feasible, {
        kind: "alternatives",
        values: [...HULLS[kind]].sort(),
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
    assert.ok(!result.success, "admitted");
    assert.deepEqual(
      result.errors
        .map(({ segments }) => segments[segments.length - 1])
        .sort(),
      ["beam", "length"],
    );
  });

  for (const [kind, draft] of [
    ["rowboat", 5 * 0.0254],
    ["canoe", 4 * 0.0254],
    ["launch", 18 * 0.0254],
  ] as const)
    test(`stands a ${kind} at its cited draft and refuses another`, (): void => {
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
      const { bottom, floor } = AutoMovieArchetypeBoat.ESTIMATES;
      const top = affordances.find(({ id }) => id === "floor")!.frame.translation.y;
      assert.ok(
        Math.abs(top - (bottom.thickness + floor.thickness - draft)) < 1e-9,
        `floor top ${top}`,
      );
      const refused = compiler.model.compile(
        AutoMovieArchetypeBoat.create({ ...params, draft: 2 }),
      );
      assert.ok(!refused.success, "admitted");
      assert.ok(refused.errors.every(({ segments }) => segments.includes("draft")));
    });

  test("records the named hull, and none for a launch", (): void => {
    const hull = (params: Omit<AutoMovieArchetypeBoat.IParams, "location">) =>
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
    assert.equal(hull({ kind: "launch", model: "thamesSkiff" }), undefined);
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
      return requireArchetypeFixture(
        compiler.model.product(publication, { type: "runningGear" }),
      );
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
