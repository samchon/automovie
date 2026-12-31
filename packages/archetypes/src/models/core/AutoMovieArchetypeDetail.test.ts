import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { scaled } from "../../internal/authored-measures/scaled";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { separateModelDrawings } from "../../internal/test/archetypes/separateModelDrawings";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeScenicBasket } from "../props/container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeFork } from "../props/household/AutoMovieArchetypeFork";
import { AutoMovieArchetypeRake } from "../props/tool/AutoMovieArchetypeRake";
import { AutoMovieArchetypeBand } from "./AutoMovieArchetypeBand";
import { AutoMovieArchetypeDetail } from "./AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "./AutoMovieArchetypeSketch";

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
        diameter: AutoMovieArchetypeBand.value("m", diameter, TEST_SOURCE),
        between: AutoMovieArchetypeBand.value("m", between, TEST_SOURCE),
        sleeveLength: AutoMovieArchetypeBand.value("m", sleeveLength, TEST_SOURCE),
        sleeveDiameter: AutoMovieArchetypeBand.value("m", sleeveDiameter, TEST_SOURCE),
        mass: AutoMovieArchetypeBand.value("kg", mass, TEST_SOURCE),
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
  const form = AutoMovieArchetypeSketch.revolve([
    { x: scaled(0.45, width), y: scaled(-0.5, span) },
    { x: scaled(0.5, width), y: scaled(-0.49, span) },
    { x: scaled(0.5, width), y: scaled(0.49, span) },
    { x: scaled(0.45, width), y: scaled(0.5, span) },
  ]);
  for (const kind of ["mens", "womens"] as const) {
    const bar = barbellDeclaration(kind);
    const unused = { get drawings(): never { return assert.fail("low mode read a drawing"); } };
    assert.equal(AutoMovieArchetypeDetail.apply(bar, unused), bar);
    const low = AutoMovieArchetypeDetail.apply(bar, { detail: "low", drawings: [{ part: "shaft", form }] });
    const high = AutoMovieArchetypeDetail.apply(bar, { detail: "high", drawings: [{ part: "shaft", form }] });
    assertArchetypeDetail(low, high, [{ spinLeft: [90], spinRight: [-135] }]);
    assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "low", drawings: [] }), low);
    assert.equal(AutoMovieArchetypeDetail.apply(bar, { detail: "high", drawings: [] }), bar);
  }
});

test("a broken drawing leaves the original model available with a named finding", () => {
  const model = barbellDeclaration("mens");
  const form: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.5 };
  assertArchetypeFault(AutoMovieArchetypeDetail.apply(model, { detail: "high", drawings: [{ part: "shaft", form }] }), /Bevel inset/);
});

for (const [name, create] of [
  ["fork", (detail: AutoMovieArchetypeDetail.TMode) => AutoMovieArchetypeFork.create({ ...AutoMovieArchetypeFork.REFERENCE, tines: 3, detail })],
  ["rake", (detail: AutoMovieArchetypeDetail.TMode) => AutoMovieArchetypeRake.create({ ...OWN_LONG_TOOL_INPUTS.rake, detail })],
] as const)
  test(`replacing the ${name} drawing removes the old sweep but keeps the physical teeth`, () => {
    const low: IAutoMovieModelDeclaration = create("low");
    const high: IAutoMovieModelDeclaration = create("high");
    const solid = low.groups?.find(({ each }) => each?.outlines?.tines);
    const sweep = high.groups?.find(({ each }) => each?.sweepOutlines?.tines);
    assert.ok(solid && sweep);
    assert.deepEqual(sweep.count, solid.count);
    assert.equal(sweep.index, solid.index);
    const handle = high.drawings?.find(({ part }) => part === "handle");
    assert.ok(handle);
    const replaced = AutoMovieArchetypeDetail.apply(high, { detail: "high", drawings: [handle] });
    assert.deepEqual(replaced, { ...low, drawings: [handle] });
    assert.deepEqual(assertArchetypeDetail(low, replaced).drawn, new Set(["handle"]));
    assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "low", drawings: [] }), low);
    assert.deepEqual(high, create("high"));

    // The same count can supply both a removable sweep and rows of physical teeth.
    const { each, ...sequence } = solid;
    assert.ok(each);
    const sections = [{ count: solid.count, each: [each] }];
    const sectioned = { ...sequence, sections, enabled: 1 };
    const physical = { ...low, groups: low.groups!.map((group) => group === solid ? sectioned : group) };
    const mixed = {
      ...physical,
      groups: physical.groups.map((group) => group === sectioned ? { ...sectioned, each: sweep.each } : group),
    };
    assert.deepEqual(AutoMovieArchetypeDetail.apply(mixed, { detail: "low", drawings: [] }), physical);
    const dressed = AutoMovieArchetypeDetail.apply(mixed, { detail: "high", drawings: [handle] });
    assert.deepEqual(assertArchetypeDetail(physical, dressed).drawn, new Set(["handle"]));
  });

test("one panel drawing follows the first half, middle and last half of a basket", () => {
  const high: IAutoMovieModelDeclaration = AutoMovieArchetypeScenicBasket.create({
    kind: "woodenFishBasket", ...AutoMovieArchetypeScenicBasket.REFERENCE, build: { panels: 5 }, detail: "high",
  });
  const group = high.groups?.find(({ index }) => index === "panel");
  assert.ok(group);
  const { cycle, ...base } = group;
  const [side, middle] = cycle ?? [];
  assert.ok(side && middle);
  const { drawings, ...plainSide } = side;
  const { drawings: _other, ...plainMiddle } = middle;
  assert.ok(drawings?.length);
  const when = [{ axis: "kind", option: "woodenFishBasket" }] as const;
  const low = {
    ...high,
    groups: [{ ...base, when, firstHalf: plainSide, atMiddle: plainMiddle, lastHalf: plainSide }],
  };
  const selected = AutoMovieArchetypeDetail.apply(low, { detail: "high", drawings });
  assert.deepEqual(selected.groups, [{ ...base, when, firstHalf: side, atMiddle: middle, lastHalf: side }]);
  assert.deepEqual(assertArchetypeDetail(low, selected).drawn, new Set([
    "willow-panel-0", "willow-panel-1", "willow-panel-2", "willow-panel-3", "willow-panel-4",
  ]));
  assert.deepEqual(AutoMovieArchetypeDetail.apply(selected, { detail: "low", drawings: [] }), low);
  // A partial last row must not add a sixth panel or lift the drawing out of the row.
  const count = { name: "rows", value: 3, least: 1, reason: "Two panels share a row." };
  const rows = {
    ...high,
    groups: [{ ...base, when, sections: [{ count, each: [plainSide, plainMiddle] }] }],
  };
  const striped = AutoMovieArchetypeDetail.apply(rows, { detail: "high", drawings });
  assert.deepEqual(striped.groups, [{ ...base, when, sections: [{ count, each: [side, middle] }] }]);
  assert.deepEqual(assertArchetypeDetail(rows, striped).drawn, new Set([
    "willow-panel-0", "willow-panel-1", "willow-panel-2", "willow-panel-3", "willow-panel-4",
  ]));
  assert.deepEqual(AutoMovieArchetypeDetail.apply(striped, { detail: "low", drawings: [] }), rows);
});

test("the bar's counted collars stay with their group drawing through selection and removal", () => {
  const bar = barbellDeclaration("mens");
  const shaft = AutoMovieArchetypeSketch.revolve([{ x: 0.014, y: -0.655 }, { x: 0.014, y: 0.655 }]);
  const collar = AutoMovieArchetypeSketch.revolve([{ x: 0.016, y: -0.005 }, { x: 0.016, y: 0.005 }]);
  const group: IAutoMovieModelDeclaration.IGroup<BarbellDimension> = {
    index: "collar",
    count: { name: "collars", value: 2, least: 2, reason: "One collar at either grip." },
    each: {
      drawingBodies: {
        shaft: [{
          form: collar,
          offset: { y: { operator: "-", left: { dimension: "{collar}" }, right: 0.5 } },
        }],
      },
    },
  };
  const drawings = [{ part: "shaft", form: AutoMovieArchetypeSketch.group([{ form: shaft }]) }];
  const high = AutoMovieArchetypeDetail.apply({ ...bar, groups: [group] }, { detail: "high", drawings });
  assert.deepEqual(high.groups, [group]);
  assert.deepEqual(separateModelDrawings(high).physical, bar);
  assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "low", drawings: [] }), bar);
  const plain = [{ part: "shaft", form: shaft }];
  assert.deepEqual(AutoMovieArchetypeDetail.apply(high, { detail: "high", drawings: plain }), { ...bar, drawings: plain });
  const { drawn, after } = assertArchetypeDetail(bar, high, [{ spinLeft: [90] }]);
  assert.deepEqual(drawn, new Set(["shaft"]));
  for (const y of [-0.505, 0.505]) {
    assert.ok(after("shaft").some(({ x, y: along, z }) =>
      Math.abs(along - y) <= 1e-6 && Math.abs(Math.hypot(x, z) - 0.016) <= 1e-6));
  }
});
