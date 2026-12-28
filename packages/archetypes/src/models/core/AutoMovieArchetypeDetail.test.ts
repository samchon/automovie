import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { scaled } from "../../internal/authored-measures/scaled";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeBand as Band } from "./AutoMovieArchetypeBand";
import { AutoMovieArchetypeDetail as Detail } from "./AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "./AutoMovieArchetypeSketch";

type BarbellAffordance = "grip" | "spinLeft" | "spinRight";
type BarbellDimension = "diameter" | "between" | "sleeveLength" | "sleeveDiameter" | "mass";

const TEST_SOURCE = { type: "estimate", reason: "detail unit fixture" } as const;

function barbellDeclaration(
  kind: "mens" | "womens",
): IAutoMovieModelDeclaration<BarbellAffordance, BarbellDimension> {
  const diameter = kind === "mens" ? 0.028 : 0.025;
  const between = 1.31;
  const sleeveLength = kind === "mens" ? 0.415 : 0.32;
  const sleeveDiameter = 0.05;
  const mass = kind === "mens" ? 20 : 15;
  return {
    type: "model",
    id: `barbell-${kind}`,
    name: `barbell-${kind}`,
    draw: {
      family: "barbell",
      units: {
        diameter: "m",
        between: "m",
        sleeveLength: "m",
        sleeveDiameter: "m",
        mass: "kg",
      },
      bands: {
        diameter: Band.value("m", diameter, TEST_SOURCE),
        between: Band.value("m", between, TEST_SOURCE),
        sleeveLength: Band.value("m", sleeveLength, TEST_SOURCE),
        sleeveDiameter: Band.value("m", sleeveDiameter, TEST_SOURCE),
        mass: Band.value("kg", mass, TEST_SOURCE),
      },
    },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, { dimension: "diameter" }),
          height: { dimension: "between" },
        },
        color: "#80858c",
        roughness: 0.35,
      },
      {
        id: "sleeveLeft",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, { dimension: "sleeveDiameter" }),
          height: { dimension: "sleeveLength" },
        },
        color: "#9aa0a8",
        roughness: 0.35,
      },
      {
        id: "sleeveRight",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, { dimension: "sleeveDiameter" }),
          height: { dimension: "sleeveLength" },
        },
        color: "#9aa0a8",
        roughness: 0.35,
      },
    ],
    connections: [
      {
        parent: { part: "shaft", offset: { x: 0, y: scaled(-0.5, { dimension: "between" }), z: 0 } },
        child: { part: "sleeveLeft", offset: { x: 0, y: scaled(0.5, { dimension: "sleeveLength" }), z: 0 } },
      },
      {
        parent: { part: "shaft", offset: { x: 0, y: scaled(0.5, { dimension: "between" }), z: 0 } },
        child: { part: "sleeveRight", offset: { x: 0, y: scaled(-0.5, { dimension: "sleeveLength" }), z: 0 } },
      },
    ],
    joints: [
      {
        id: "spinLeft",
        kind: "hinge",
        at: { part: "shaft", offset: { x: 0, y: scaled(-0.5, { dimension: "between" }), z: 0 } },
        carries: ["sleeveLeft"],
        travel: 180,
        reverse: 180,
      },
      {
        id: "spinRight",
        kind: "hinge",
        at: { part: "shaft", offset: { x: 0, y: scaled(0.5, { dimension: "between" }), z: 0 } },
        carries: ["sleeveRight"],
        travel: 180,
        reverse: 180,
      },
    ],
    sites: [
      {
        id: "grip",
        at: { part: "shaft" },
        length: { dimension: "between" },
        aperture: { dimension: "diameter" },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "steel",
    },
  };
}

test("low detail never reads the drawing list and high detail preserves rotating sleeves and grips", () => {
  const width = { dimension: "diameter" } as const;
  const span = { dimension: "between" } as const;
  const form = Sketch.revolve([
    { x: scaled(0.45, width), y: scaled(-0.5, span) },
    { x: scaled(0.5, width), y: scaled(-0.49, span) },
    { x: scaled(0.5, width), y: scaled(0.49, span) },
    { x: scaled(0.45, width), y: scaled(0.5, span) },
  ]);
  for (const kind of ["mens", "womens"] as const) {
    const bar = barbellDeclaration(kind);
    const unused = { get drawings(): never { return assert.fail("low mode read a drawing"); } };
    assert.equal(Detail.apply(bar, unused), bar);
    const low = Detail.apply(bar, { detail: "low", drawings: [{ part: "shaft", form }] });
    const high = Detail.apply(bar, { detail: "high", drawings: [{ part: "shaft", form }] });
    assertArchetypeDetail(low, high, [{ spinLeft: [90], spinRight: [-135] }]);
    assert.deepEqual(Detail.apply(high, { detail: "low", drawings: [] }), low);
    assert.equal(Detail.apply(bar, { detail: "high", drawings: [] }), bar);
  }
});

test("a broken drawing leaves the original model available with a named finding", () => {
  const model = barbellDeclaration("mens");
  const form: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.5 };
  assertArchetypeFault(Detail.apply(model, { detail: "high", drawings: [{ part: "shaft", form }] }), /Bevel inset/);
});
