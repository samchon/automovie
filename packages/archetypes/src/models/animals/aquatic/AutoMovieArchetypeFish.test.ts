import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMovieVector3 } from "@automovie/interface";

import { CHAIN_INPUTS } from "../../../executable/cases/internal/CHAIN_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

type Fish = IAutoMovieModelPublication;

function fish(seed: number): Fish {
  return requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeFish.create({ location: { file: "src/models/animals/aquatic/AutoMovieArchetypeFish.test.ts", line: 18, column: 5 },
      ...CHAIN_INPUTS.fish,
      length: undefined,
      // The tail must fit even the smallest draw of 254 mm.
      peduncle: 0.21,
    }, seed),
  ));
}

function spanArchetypeParts(model: Fish, parts: readonly string[] | null, along: IAutoMovieVector3) {
  const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["extent"], sites: [] }));
  const { min, max } = requireArchetypeFixture(reader.read({ type: "extent", state: {}, parts, along }));
  return [min, max] as const;
}
/** Snout to the caudal fin's tip, measured along the body. */
function length(model: Fish): number {
  const [tail, snout] = spanArchetypeParts(model, null, { x: 0, y: 0, z: 1 });
  return snout - tail;
}

describe("AutoMovieArchetypeFish", (): void => {
  test("draws the trout's total length inside the Missouri Department of Conservation's 254 to 381 mm", (): void => {
    assert.deepEqual(
      archetypeBandSweep([
        {
          name: "rainbow trout total length",
          minimum: 0.254,
          maximum: 0.381,
          source: "Missouri Department of Conservation, rainbow trout",
          measure: (seed: number): number => length(fish(seed)),
        },
      ]),
      [],
    );
  });

  test("weighs the trout by FishBase's length-weight relation at its measured length", (): void => {
    for (const seed of [0, 1, 2]) {
      const model: Fish = fish(seed);
      // FishBase, Oncorhynchus mykiss: W = 0.00933 L^3.03, grams from centimetres.
      const grams: number = 0.00933 * (length(model) * 100) ** 3.03;
      assert.ok(Math.abs(model.model.properties!.mass - grams / 1000) <= 1e-12, `${seed}: ${model.model.properties!.mass}`);
    }
  });

  test("lays the snout at the origin, the body along -Z on the belly at Y = 0", (): void => {
    const model: Fish = fish(0);
    assert.ok(Math.abs(spanArchetypeParts(model, null, { x: 0, y: 0, z: 1 })[1]) <= 1e-12, "snout");
    const body: string[] = model.model.parts.map(({ id }) => id).filter((id: string): boolean => id.startsWith("segment-"));
    const belly: number = spanArchetypeParts(model, body, { x: 0, y: 1, z: 0 })[0];
    assert.ok(Math.abs(belly) <= 1e-12, `belly ${belly}`);
  });

  test("hinges the body's equal links one behind another and chains them head to tail in the rig", (): void => {
    const model: Fish = fish(0);
    const stations: number[] = Array.from(
      { length: AutoMovieArchetypeFish.SEGMENTS - 1 },
      (_, i: number): number => model.model.affordances.find(({ id }) => id === `segment${i + 1}`)!.frame.translation.z,
    );
    assert.ok(stations[0]! < 0, "the first hinge lies behind the snout");
    stations.forEach((z: number, i: number): void =>
      assert.ok(Math.abs(z - (i + 1) * stations[0]!) <= 1e-12, `segment${i + 1} a link behind the one ahead: ${z}`),
    );
    const entity = model.model.entity;
    assert.ok(entity);
    for (let k: number = 1; k < AutoMovieArchetypeFish.SEGMENTS; ++k)
      assert.equal(
        entity.rig.bones.find(({ bone }) => bone === `segment${k}`)?.parent,
        k === 1 ? "root" : `segment${k - 1}`,
        `segment${k}`,
      );
  });
});
