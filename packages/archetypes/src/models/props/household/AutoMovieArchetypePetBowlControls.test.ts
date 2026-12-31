import type { IAutoMovieModelReader, IAutoMovieModelSiteSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../../internal/test/parts/assertPartColorChange";
import { assertPartMassChange } from "../../../internal/test/parts/assertPartMassChange";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePetBowl } from "./AutoMovieArchetypePetBowl";

for (const [kind, colors] of [
  ["bowl", ["shell", "foot"]],
  ["foodScoop", ["cup", "handle"]],
  ["foodBag", ["bag", "food"]],
] as const) {
  test(`weighs two pet feeding specimens of the same size for ${kind}`, () =>
    assertPartMassChange((kg) => AutoMovieArchetypePetBowl.part({ kind, kg }), kind === "bowl" ? 0.6 : 0.08));

  for (const color of colors)
    test(`changes the pet feeding finish on ${kind} ${color}`, () =>
      assertPartColorChange((hex) => AutoMovieArchetypePetBowl.part({ kind, colors: { [color]: hex } })));
}

test("sizes the pet feeding bowl from the rubber foot to the rim", () => {
  const bowl = AutoMovieArchetypePetBowl.part({
    baseDiameter: 0.28, height: 0.09, floorThickness: 0.014, footHeight: 0.01, kg: 0.7,
  });
  assertObjectPart(bowl, { kg: 0.7, size: [0.28, 0.09, 0.28] });
  readObjects({
    bowl,
    standard: AutoMovieArchetypePetBowl.part({ floorDiameter: 0.13 }),
    widerFloor: AutoMovieArchetypePetBowl.part({ floorDiameter: 0.15 }),
    widerRim: AutoMovieArchetypePetBowl.part({ rimDiameter: 0.2 }),
    thicker: AutoMovieArchetypePetBowl.part({ wallThickness: 0.01 }),
  }, ({ site, weigh }) => {
    assertTriple(site("bowl", "inside").at, [0, 0.024, 0], "floor above foot");
    assertTriple(site("bowl", "rimGrip").at, [0, 0.09, 0], "rim");
    // Stating a dimension replaces the reference weight with the weight of the materials.
    const baseline = weigh("standard").mass;
    assert.ok(weigh("widerFloor").mass < baseline, "a larger bore takes material away");
    assert.ok(weigh("widerRim").mass > baseline, "a longer lip adds material");
    assert.ok(weigh("thicker").mass > baseline, "a thicker wall adds material");
  });
});

test("reaches along the pet feeding scoop from the near edge of its cup", () => {
  const scoop = AutoMovieArchetypePetBowl.part({
    kind: "foodScoop", cupDiameter: 0.12, cupDepth: 0.08, wallThickness: 0.005,
    handleLength: 0.14, handleThickness: 0.016, kg: 0.1,
  });
  assertObjectPart(scoop, { kg: 0.1, size: [0.12, 0.08, 0.26] });
  readObjects({
    scoop,
    standard: AutoMovieArchetypePetBowl.part({ kind: "foodScoop", handleWidth: 0.025 }),
    wider: AutoMovieArchetypePetBowl.part({ kind: "foodScoop", handleWidth: 0.035 }),
    broader: AutoMovieArchetypePetBowl.part({ kind: "foodScoop", cupBaseDiameter: 0.085 }),
  }, ({ site, weigh }) => {
    assertTriple(site("scoop", "cup").at, [0, 0.005, 0], "cup floor");
    assertTriple(site("scoop", "grip").at, [0, 0.072, 0.13], "midpoint of handle");
    const baseline = weigh("standard");
    const wide = weigh("wider");
    const broad = weigh("broader");
    assert.ok(wide.mass > baseline.mass && wide.centre[2] > baseline.centre[2], "more handle");
    assert.ok(broad.mass > baseline.mass && broad.centre[2] < baseline.centre[2], "more cup");
  });
});

test("keeps the pet feeding bag sewn at every corner while dispensing loose food", () => {
  const bag = AutoMovieArchetypePetBowl.part({
    kind: "foodBag", bagWidth: 0.2, bagDepth: 0.09, bagHeight: 0.32, wallThickness: 0.002,
    filled: 0.5, foodDensity: 470, repose: 29, kg: 0.07,
    sheet: { fabric: { bending: 0.00003, shear: 36 }, source: "sheet test" },
    stream: { flow: 2e-5, speed: 0.3, falls: 0.2 },
  });
  readObjects({ bag }, ({ site, weigh, compiler }) => {
    assertNear(weigh("bag").mass, 0.07, "empty film");
    assertTriple(site("bag", "bagGrip").at, [0.1, 0.161, 0], "side seam");
    assertTriple(site("bag", "mouth").at, [0, 0.32, 0.044], "front edge");
    assertTriple(site("bag", "foodTop").at, [0, 0.161, 0], "half full at rest");
    const ref = { target: "part-model", id: "bag" } as const;
    const { outputs = [] } = requireArchetypeFixture(compiler.model.product(ref, { type: "scene" }));
    const fill = outputs.find(({ to }) => to.type === "fill");
    const stream = outputs.find(({ to }) => to.type === "stream");
    assert.ok(fill?.to.type === "fill" && stream?.to.type === "stream");
    assert.notEqual(fill.channel, stream.channel);
    assert.deepEqual([fill.factor, fill.to.share, fill.to.density, fill.to.repose], [1, 0.5, 470, 29]);
    assert.deepEqual([stream.factor, stream.to.speed, stream.to.falls], [2e-5, 0.3, 0.2]);
    const panels = Object.values(requireArchetypeFixture(compiler.model.product(ref, { type: "yields" })));
    assert.equal(panels.length, 4);
    const sites = panels.flatMap((panel) => {
      assert.equal(panel.type, "sheet");
      assert.equal(panel.held.length, 4);
      return panel.held;
    });
    assert.equal(new Set(sites).size, 16);
    const reader = requireArchetypeFixture(compiler.model.prepare(ref, { tables: ["site"], sites }));
    const placement = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    // The side seams meet the inside of the front and back films.
    const expected: string[] = [];
    for (const y of [2, 320])
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          expected.push([100 * x, y, 44 * z].join(), [99 * x, y, 43 * z].join());
    for (const [filling, pouring] of [[0, 0], [-0.25, 1], [-0.5, 0], [0.5, 0], [0, 0]] as const) {
      const state: IAutoMovieModelReader.IState = {
        [fill.channel]: [filling], [stream.channel]: [pouring],
      };
      const corners: string[] = sites.map((id): string => {
        const pose: IAutoMovieModelSiteSample = requireArchetypeFixture(
          reader.read({ type: "site", id, state, placement }),
        );
        const { x, y, z } = pose.frame.translation;
        return [x, y, z].map((value) => {
          const mm = Math.round(1000 * value);
          assertNear(value, mm / 1000, id);
          return mm;
        }).join();
      });
      assert.deepEqual(corners.sort(), expected.slice().sort());
    }
  });
});

test("a feeding bowl keeps its bore, foot and grip as the shell changes", () => {
  const params = {
    kind: "bowl", baseDiameter: 0.28, rimDiameter: 0.2, floorDiameter: 0.15,
    height: 0.09, floorThickness: 0.014, wallThickness: 0.01, footHeight: 0.01, mass: 0.7,
    colors: { shell: "#783612", foot: "#162435" },
  } as const;
  const plain = AutoMovieArchetypePetBowl.create(params);
  const detail = assertArchetypeDetail(plain, AutoMovieArchetypePetBowl.create({ ...params, detail: "high" }));
  assert.ok(detail.drawn.has("wall"));
  const { reader, model, site, affordance } = prepareArchetype(plain);
  for (const color of Object.values(params.colors))
    assert.ok(model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(site("rest").y, 0, "stands on rubber");
  assertNear(site("inside").y, 0.024, "foot plus floor");
  assertNear(affordance("inside").width!, 0.15, "clear floor");
  assertNear(affordance("rimGrip").aperture!, 0.01, "rim thickness");
  assertNear(site("rimGrip").z, 0.105, "centre of the lip");
  assertNear(site("rimGrip").y, 0.09, "top");
  assertNear(archetypeExtent(reader, "x", ["floor"]).size, 0.28, "base");
});

test("the scoop grip runs along a handle set halfway into the cup wall", () => {
  const params = {
    kind: "foodScoop", cupDiameter: 0.12, cupBaseDiameter: 0.085, cupDepth: 0.08,
    wallThickness: 0.005, handleLength: 0.14, handleWidth: 0.035,
    handleThickness: 0.016, mass: 0.1, colors: { cup: "#9a4131", handle: "#142104" },
  } as const;
  const plain = AutoMovieArchetypePetBowl.create(params);
  const detail = assertArchetypeDetail(plain, AutoMovieArchetypePetBowl.create({ ...params, detail: "high" }));
  assert.ok(detail.drawn.has("wall") && detail.drawn.has("handle"));
  const { reader, model, site, affordance } = prepareArchetype(plain);
  for (const color of Object.values(params.colors))
    assert.ok(model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(site("cup").y, 0.005, "cup floor");
  assertNear(affordance("cup").width!, 0.085, "inside");
  assertNear(site("grip").z, 0.1275, "handle midpoint");
  assertNear(site("grip").y, 0.075, "just below the rim");
  assertNear(affordance("grip").length!, 0.14, "grip length");
  assertNear(affordance("grip").aperture!, 0.016, "grip thickness");
  assertNear(archetypeExtent(reader, "x", ["handle"]).size, 0.035, "handle width");
});

test("a taller pet food bag uses the same default share of its inner height", () => {
  const standard = AutoMovieArchetypePetBowl.part({ kind: "foodBag" });
  const tall = AutoMovieArchetypePetBowl.part({ kind: "foodBag", bagHeight: 0.56, wallThickness: 0.002, kg: 0.09 });
  readObjects({ standard, tall }, ({ site, weigh, compiler }) => {
    for (const [id, height, tare] of [["standard", 0.161, 0.05], ["tall", 0.322, 0.09]] as const) {
      assertNear(weigh(id).mass, tare, "tare");
      assertNear(site(id, "foodTop").at[1], height, "loose food");
      const ref = { target: "part-model", id } as const;
      const { outputs } = requireArchetypeFixture(compiler.model.product(ref, { type: "scene" }));
      const fill = outputs?.find(({ to }) => to.type === "fill");
      assert.ok(fill?.to.type === "fill");
      assertNear(fill.to.share!, 160 / 279, "share of the space above the floor");
      assert.equal(fill.to.density, 400);
      assert.equal(fill.to.repose, 35);
    }
  });
});
