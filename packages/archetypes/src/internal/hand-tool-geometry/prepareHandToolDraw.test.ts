import { AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { HAND_TOOL_DRAW_BANDS } from "./HAND_TOOL_DRAW_BANDS";
import { HAND_TOOL_DRAW_MODELS } from "./HAND_TOOL_DRAW_MODELS";
import type { HandToolDrawDimension } from "./HandToolDrawDimension";
import type { HandToolDrawKind } from "./HandToolDrawKind";
import { prepareHandToolDraw } from "./prepareHandToolDraw";

const KINDS: readonly HandToolDrawKind[] = ["hammer", "saw", "screwdriver", "spoon", "fork", "ladle", "knife", "primingWire"];
const DIMENSIONS: readonly HandToolDrawDimension[] = ["length", "gripDiameter", "blade", "bladeWidth", "bowl", "mass"];

test("draws every banded dimension of every kind inside its band", (): void => {
  const rows: archetypeBandSweep.IRow[] = [];
  for (const kind of KINDS) {
    const bands: Readonly<Partial<Record<HandToolDrawDimension, IAutoMovieArchetypeBand>>> = HAND_TOOL_DRAW_BANDS[kind];
    for (const dimension of DIMENSIONS) {
      const band: IAutoMovieArchetypeBand | undefined = bands[dimension];
      if (band === undefined) continue;
      rows.push({
        name: `${kind} ${dimension}`,
        minimum: band.minimum,
        maximum: band.maximum,
        source: band.source,
        measure: (seed: number): number => {
          const value: number | undefined = prepareHandToolDraw(kind, {}, seed).d[dimension];
          assert(value !== undefined, `${kind} ${dimension}`);
          return value;
        },
      });
    }
  }
  assert.deepEqual(archetypeBandSweep(rows), []);
});

test("takes each band's midpoint without a seed and a fixed value as given", (): void => {
  const band = HAND_TOOL_DRAW_BANDS.spoon.length;
  assert.equal(prepareHandToolDraw("spoon", {}).d.length, (band.minimum + band.maximum) / 2);
  assert.equal(prepareHandToolDraw("spoon", { length: 0.14 }, 9).d.length, 0.14);
  assert.deepEqual(prepareHandToolDraw("saw", {}, 4).d, prepareHandToolDraw("saw", {}, 4).d);
});

test("takes a table knife whole from one read model, the Eichenlaub without a seed", (): void => {
  const models = HAND_TOOL_DRAW_MODELS.knife;
  assert(models !== undefined);
  const { d } = prepareHandToolDraw("knife", {});
  assert.deepEqual({ length: d.length, blade: d.blade, bladeWidth: d.bladeWidth, mass: d.mass }, models.eichenlaub);
  const welch = prepareHandToolDraw("knife", { model: "robertWelch" }, 3).d;
  assert.deepEqual({ length: welch.length, blade: welch.blade, bladeWidth: welch.bladeWidth, mass: welch.mass }, models.robertWelch);
});

test("refuses a fixed value outside its band, of another kind or owned by the knife's model", (): void => {
  assert.throws(() => prepareHandToolDraw("spoon", { length: 0.5 }), { name: "AutoMovieArchetypeRefusal", axis: "length" });
  assert.throws(() => prepareHandToolDraw("spoon", { bowl: 0.09 }), { name: "AutoMovieArchetypeRefusal", axis: "bowl" });
  assert.throws(() => prepareHandToolDraw("knife", { length: 0.2 }), { name: "AutoMovieArchetypeRefusal", axis: "length" });
});

test("hands back a builder carrying the scene id, the kind's name and a metal ring", (): void => {
  const { builder } = prepareHandToolDraw("hammer", { id: "bench/hammer" }, 1);
  builder.box("part", AutoMovieEngineVector3.create(0.1, 0.1, 0.1), AutoMovieEngineVector3.create(0, 0, 0));
  const model = builder.build(1);
  assert.equal(model.id, "bench/hammer");
  assert.equal(model.name, "hammer");
  assert.equal(model.acoustic, "metal");
  assert.equal(model.physicalMaterial, "composite");
});
