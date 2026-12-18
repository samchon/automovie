import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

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
      const result = AutoMovieArchetypeBoat.create({ kind, model }, 1);
      assert.ok(!result.success, "admitted");
      const [finding, ...rest] = result.errors;
      assert.equal(rest.length, 0);
      assert.equal(finding!.path, "model");
      assert.equal(finding!.value, model);
      assert.deepEqual(finding!.feasible, {
        kind: "alternatives",
        values: HULLS[kind],
      });
    });
  }

  test("reports a length and a beam of nothing together", (): void => {
    const result = AutoMovieArchetypeBoat.create({
      kind: "rowboat",
      model: "whitehall17",
      length: 0,
      beam: 0,
    });
    assert.ok(!result.success, "admitted");
    assert.deepEqual(result.errors.map(({ path }) => path).sort(), [
      "beam",
      "length",
    ]);
  });

  test("records the named hull, and none for a launch", (): void => {
    const hull = (params: AutoMovieArchetypeBoat.IParams) =>
      requireArchetypeFixture(AutoMovieArchetypeBoat.create(params, 1))
        .provenance.models["model"];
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
          AutoMovieArchetypeBoat.create({ kind }, seed),
        );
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
              AutoMovieArchetypeBoat.create({
                kind,
                model,
                ...(layup === undefined ? {} : { layup }),
              }),
            ).dimensions,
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
    const sheet = (kind: AutoMovieArchetypeBoat.Kind) =>
      AutoMovieArchetypeBoat.vehicle(
        requireArchetypeFixture(AutoMovieArchetypeBoat.create({ kind }, 1)),
      );
    assert.deepEqual(
      sheet("rowboat").rowers?.map(({ oars }) => oars.length),
      [2],
    );
    assert.equal(sheet("canoe").rowers, undefined);
  });
});
