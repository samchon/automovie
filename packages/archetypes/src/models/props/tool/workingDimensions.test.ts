import { AutoMovieCompiler } from "@automovie/compiler";
import { readPieceBounds } from "../../../internal/test/archetypes/readPieceBounds";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertAuthoredCount } from "../../../internal/test/archetypes/assertAuthoredCount";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeScenicBasket } from "../container/AutoMovieArchetypeScenicBasket";
import { AutoMovieArchetypeCookingPot } from "../household/AutoMovieArchetypeCookingPot";
import { AutoMovieArchetypeForestAxe } from "./AutoMovieArchetypeForestAxe";
import { AutoMovieArchetypePackingTools } from "./AutoMovieArchetypePackingTools";
import { AutoMovieArchetypeRake } from "./AutoMovieArchetypeRake";
import { AutoMovieArchetypeShovel } from "./AutoMovieArchetypeShovel";

test("an invalid tine count leaves the rake head and grip without a working face", () =>
  assertAuthoredCount({
    part: (tines) => AutoMovieArchetypeRake.part({ tines, kg: 1.1 }),
    input: "tines",
    least: 2,
    built: (count) => count,
    group: /tine\d/,
    named: /^face$/,
    kg: 1.1,
  }));

test("the rake keeps its outer span when pitch or tine count changes", () => {
  for (const [tines, tineGap] of [[4, 1], [4, 2], [8, 2]] as const) {
    const rake = AutoMovieArchetypeRake.part({ tines, tineGap, width: 0.44 });
    readObjects({ rake }, ({ compiler, site }) => {
      const model = requireArchetypeFixture(compiler.parts.appearance("rake"));
      const width = 0.44 / (tines + (tines - 1) * tineGap);
      const bounds = readPieceBounds(compiler, "rake");
      const spans = Array.from({ length: tines }, (_, index) =>
        bounds(model.parts.filter(({ id }) => id.includes("tine" + index))));
      assertNear(spans[0]!.max.x, 0.22, "left tine");
      assertNear(spans[tines - 1]!.min.x, -0.22, "right tine");
      const reach = site("rake", "face").at[2];
      for (const [index, { min, max }] of spans.entries()) {
        assertNear(max.x - min.x, width, "tine width");
        if (index > 0) assertNear(spans[index - 1]!.min.x - max.x, tineGap * width, "gap");
        assertNear(max.z, reach, "reach");
      }
    });
  }
});

test("the shovel fork moves both arms without moving the bar or shaft", () => {
  const shovel = (forkHeight: number) => AutoMovieArchetypeShovel.part({
    length: 1.2, gripHeight: 0.12, crossbar: 0.11, barDiameter: 0.024,
    armThickness: 0.012, armDepth: 0.016, forkHeight,
  });
  readObjects({ low: shovel(0.018), high: shovel(0.036) }, ({ compiler, site }) => {
    for (const [id, base] of [["low", 1.098], ["high", 1.116]] as const) {
      const model = requireArchetypeFixture(compiler.parts.appearance(id));
      const bounds = readPieceBounds(compiler, id);
      for (const [side, x] of [["armLeft", 0.049], ["armRight", -0.049]] as const) {
        const { min, max } = bounds(model.parts.filter(({ id }) => id.includes(side)));
        assertTriple([min.x, min.y, min.z], [x - 0.006, base, -0.008], side);
        assertTriple([max.x, max.y, max.z], [x + 0.006, 1.188, 0.008], side);
      }
      assertTriple(site(id, "grip").at, [0, 1.188, 0], "bar");
    }
    assert.deepEqual(site("low", "supportGrip"), site("high", "supportGrip"));
  });
});

test("bow moves the handle grip while only wood responds to its density", () => {
  const axe = (bow: number, handleDensity: number) => AutoMovieArchetypeForestAxe.part({ bow, handleDensity });
  readObjects({
    plain: axe(0, 700), heavy: axe(0, 900), bent: axe(0.03, 700), dense: axe(0.03, 900),
  }, ({ weigh, site }) => {
    const straight = Math.PI * 0.015 ** 2 * 0.56;
    assertNear(weigh("heavy").mass - weigh("plain").mass, 200 * straight, "straight handle");
    assertNear((weigh("dense").mass - 0.9) / 900, (weigh("bent").mass - 0.9) / 700, "bowed volume");
    assertTriple(site("plain", "grip").at, [0, 0.37, 0], "straight");
    assertTriple(site("bent", "grip").at, [0, 0.37, 0.03], "bowed");
    assert.deepEqual(site("plain", "edge"), site("bent", "edge"));
  });
});

test("only an installed pot or basket lid can come loose", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const loose = (part: IAutoMoviePartAssembly) => requireArchetypeFixture(
      compiler.model.product(AutoMovieArchetypePart.model("vessel", AutoMovieArchetypePart.use(part)), { type: "statedRig" }),
    )?.loose ?? [];
    for (const covered of [AutoMovieArchetypeCookingPot.part({ lid: true }), AutoMovieArchetypeScenicBasket.part()])
      assert.deepEqual(loose(covered), [{ type: "joints", id: "looseLid", joints: ["lid"] }]);
    for (const open of [AutoMovieArchetypeCookingPot.part({ lid: false }), AutoMovieArchetypeScenicBasket.part({ piece: "open" }), AutoMovieArchetypeScenicBasket.part({ piece: "lid" })])
      assert.deepEqual(loose(open), []);
  } finally {
    compiler.close();
  }
});

for (const detail of ["low", "high"] as const)
  test(`the ${detail} tape cutter has one tip at the middle of each pitch`, () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const teeth of [5, 10]) {
        const part = AutoMovieArchetypePackingTools.part({ kind: "packingTapeDispenser", rollWidth: 0.05, teeth });
        const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("tape", AutoMovieArchetypePart.use(part, { detail }))));
        const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
        const points: [number, number][] = [];
        for (const { id } of model.model.parts) {
          if (!id.includes("cutter") || id.includes("cutterBar")) continue;
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
          for (let i = 0; i < mesh.positions.length; i += 3)
            points.push([mesh.positions[i]!, mesh.positions[i + 2]!]);
        }
        assert.ok(points.length > 0, "cutter surface");
        const front = Math.max(...points.map(([, z]) => z));
        const tips = new Set(points.filter(([, z]) => Math.abs(front - z) < 1e-9)
          .map(([x]) => Math.round(x * 1e9)));
        assert.deepEqual(tips, new Set(Array.from({ length: teeth }, (_, index) =>
          -25_000_000 + (index + 0.5) * 50_000_000 / teeth)));
      }
    } finally {
      compiler.close();
    }
  });
