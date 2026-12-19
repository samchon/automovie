import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreEntity } from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";

import { spanArchetypeParts } from "../../../executable/cases/internal/spanArchetypeParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../../internal/test/archetypes/archetypeDrawOnce";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";

type Fish = Extract<ReturnType<typeof AutoMovieArchetypeFish.create>, { success: true }>["value"];

const drawn: (kind: "trout", seed: number) => Fish = archetypeDrawOnce(
  (_: "trout", seed: number): Fish => requireArchetypeFixture(AutoMovieArchetypeFish.create({}, seed)),
);
const fish = (seed: number): Fish => drawn("trout", seed);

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
      assert.ok(Math.abs(model.body.mass - grams / 1000) <= 1e-12, `${seed}: ${model.body.mass}`);
    }
  });

  test("lays the snout at the origin, the body along -Z on the belly at Y = 0", (): void => {
    const model: Fish = fish(0);
    assert.ok(Math.abs(spanArchetypeParts(model, null, { x: 0, y: 0, z: 1 })[1]) <= 1e-12, "snout");
    const body: string[] = model.parts.map(({ id }) => id).filter((id: string): boolean => id.startsWith("segment-"));
    const belly: number = spanArchetypeParts(model, body, { x: 0, y: 1, z: 0 })[0];
    assert.ok(Math.abs(belly) <= 1e-12, `belly ${belly}`);
  });

  test("hinges the body's equal links one behind another and chains them head to tail in the rig", (): void => {
    const model: Fish = fish(0);
    const stations: number[] = Array.from(
      { length: AutoMovieArchetypeFish.SEGMENTS - 1 },
      (_, i: number): number => model.affordance(`segment${i + 1}`).frame.translation.z,
    );
    assert.ok(stations[0]! < 0, "the first hinge lies behind the snout");
    stations.forEach((z: number, i: number): void =>
      assert.ok(Math.abs(z - (i + 1) * stations[0]!) <= 1e-12, `segment${i + 1} a link behind the one ahead: ${z}`),
    );
    const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(model);
    for (let k: number = 1; k < AutoMovieArchetypeFish.SEGMENTS; ++k)
      assert.equal(
        entity.rig.bones.find(({ bone }) => bone === `segment${k}`)?.parent,
        k === 1 ? "root" : `segment${k - 1}`,
        `segment${k}`,
      );
  });
});
