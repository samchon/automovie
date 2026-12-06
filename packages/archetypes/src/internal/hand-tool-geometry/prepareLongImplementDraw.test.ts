import { AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeModelSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeModelSweep";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { LONG_IMPLEMENT_DRAW_BANDS } from "./LONG_IMPLEMENT_DRAW_BANDS";
import { LONG_IMPLEMENT_DRAW_MODELS } from "./LONG_IMPLEMENT_DRAW_MODELS";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { LongImplementDrawKind } from "./LongImplementDrawKind";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

const KINDS: readonly LongImplementDrawKind[] = [
  "sling",
  "atlatl",
  "spongeRammer",
  "worm",
  "trailHandspike",
  "forestAxe",
  "fishingRod",
  "broom",
  "mop",
  "shovel",
];

const DIMENSIONS: readonly LongImplementDrawDimension[] = [
  "length",
  "shaftDiameter",
  "edge",
  "headLength",
  "headMass",
  "pouchLength",
  "pouchWidth",
  "width",
  "spurSetback",
  "gripSetback",
  "launchSpeed",
  "mass",
];

test("draws every banded dimension of every kind inside its band", (): void => {
  const rows: archetypeBandSweep.IRow[] = [];
  for (const kind of KINDS) {
    const bands: Readonly<Partial<Record<LongImplementDrawDimension, IAutoMovieArchetypeBand>>> = LONG_IMPLEMENT_DRAW_BANDS[kind];
    for (const dimension of DIMENSIONS) {
      const band: IAutoMovieArchetypeBand | undefined = bands[dimension];
      if (band === undefined) continue;
      rows.push({
        name: `${kind} ${dimension}`,
        minimum: band.minimum,
        maximum: band.maximum,
        source: band.source,
        measure: (seed: number): number => {
          const value: number | undefined = prepareLongImplementDraw(kind, {}, seed).d[dimension];
          assert(value !== undefined, `${kind} ${dimension}`);
          return value;
        },
      });
    }
  }
  assert.deepEqual(archetypeBandSweep(rows), []);
});

test("takes each band's midpoint without a seed and a fixed value as given", (): void => {
  const band = LONG_IMPLEMENT_DRAW_BANDS.broom.length;
  assert(band !== undefined);
  assert.equal(prepareLongImplementDraw("broom", {}).d.length, (band.minimum + band.maximum) / 2);
  assert.equal(prepareLongImplementDraw("broom", { length: band.minimum }, 7).d.length, band.minimum);
  assert.deepEqual(prepareLongImplementDraw("shovel", {}, 5).d, prepareLongImplementDraw("shovel", {}, 5).d);
});

test("takes a fishing rod whole from one Daiwa Ninja X model, the shortest without a seed", (): void => {
  const models = LONG_IMPLEMENT_DRAW_MODELS.fishingRod;
  assert(models !== undefined);
  const seedless = prepareLongImplementDraw("fishingRod", {}).d;
  assert.deepEqual({ length: seedless.length, mass: seedless.mass }, models.NJX602MLFS);
  const chosen = prepareLongImplementDraw("fishingRod", { model: "NJX802HFS" }, 2).d;
  assert.deepEqual({ length: chosen.length, mass: chosen.mass }, models.NJX802HFS);
  assert.deepEqual(
    archetypeModelSweep([
      {
        name: "fishing rod length and mass",
        models: Object.values(models).map((model): readonly number[] => {
          assert(model.length !== undefined && model.mass !== undefined);
          return [model.length, model.mass];
        }),
        source: "Daiwa Ninja X Spin specifications",
        measure: (seed: number): readonly number[] => {
          const { d } = prepareLongImplementDraw("fishingRod", {}, seed);
          assert(d.length !== undefined && d.mass !== undefined);
          return [d.length, d.mass];
        },
      },
    ]),
    [],
  );
});

test("refuses a fixed value outside its band, of another kind or owned by the rod's model", (): void => {
  assert.throws(() => prepareLongImplementDraw("shovel", { length: 3 }), { name: "AutoMovieArchetypeRefusal", axis: "length" });
  assert.throws(() => prepareLongImplementDraw("broom", { pouchWidth: 0.04 }), { name: "AutoMovieArchetypeRefusal", axis: "pouchWidth" });
  assert.throws(() => prepareLongImplementDraw("fishingRod", { length: 2 }), { name: "AutoMovieArchetypeRefusal", axis: "length" });
});

test("hands back a builder carrying the scene id, the kind's name and a wooden knock", (): void => {
  const { builder } = prepareLongImplementDraw("broom", { id: "yard/broom" }, 1);
  builder.box("part", AutoMovieEngineVector3.create(0.1, 0.1, 0.1), AutoMovieEngineVector3.create(0, 0, 0));
  const model = builder.build(1);
  assert.equal(model.id, "yard/broom");
  assert.equal(model.name, "broom");
  assert.equal(model.acoustic, "wood");
  assert.equal(model.physicalMaterial, "composite");
});
