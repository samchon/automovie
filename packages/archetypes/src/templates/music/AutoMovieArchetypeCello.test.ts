import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCello } from "./AutoMovieArchetypeCello";

const PEGS: readonly string[] = [1, 2, 3, 4].map((n) => `string${n}Peg`);
const LOOSE = { endpinScrew: 180 } as const;

test("stands the cello part on its endpin, which slides once its screw is loose", () =>
  assertObjectPart(AutoMovieArchetypeCello.part({ kind: "cello" }), {
    kg: 4,
    size: [0.44, 1.49925, 0.21096],
    tolerance: 2e-3,
    bare: [...PEGS, "endpinScrew"],
    after: { endpinDraw: LOOSE },
  }));

test("weighs a cello part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeCello.part({ kind: "cello", bodyLength: 0.755 }), 4));

test("draws the endpin of the cello part in and leaves its strings", () =>
  readObjects({ cello: AutoMovieArchetypeCello.part({ kind: "cello" }) }, ({ site }) => {
    assertTriple(site("cello", "endpin").at, [0, 0, 0], "endpin out");
    const drawn = { ...LOOSE, endpinDraw: 0.27 };
    assertTriple(site("cello", "endpin", drawn).at, [0, 0.27, 0], "endpin in");
    // On the open string halfway between bridge center [0.018, 0.655, 0.15096] and nut-face center
    // [0.0117, 1.345, 0.07446]: x = 0.01485, y = 1, z = 0.11271.
    const octave = [0.01485, 1, 0.11271] as const;
    assertTriple(site("cello", "string1").at, octave, "first string center");
    assertTriple(site("cello", "string1").along, [-0.009074457, 0.993869133, -0.110189839], "first string along");
    assertTriple(site("cello", "string1").out, [0, 0.110194376, 0.993910056], "first string out");
    assertTriple(site("cello", "string1Stop12").at, octave, "octave");
    assertTriple(site("cello", "string1Stop12", drawn).at, octave, "octave with the pin in");
    assertTriple(site("cello", "string4Bow").at, [-0.017497826, 0.71, 0.144862174], "bow on the string line");
  }));

test("turns each peg of the cello part alone", () =>
  assertTurnsAlone(AutoMovieArchetypeCello.part({ kind: "cello" }), PEGS));

test("lays the cello bow part on its hair and turns its screw to both limits", () =>
  assertObjectPart(AutoMovieArchetypeCello.part({ kind: "bow" }), {
    kg: 0.08,
    size: [0.71, 0.02972, 0.0108],
    tolerance: 1e-4,
    bare: ["screwTurn"],
  }));

test("weighs a cello bow part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeCello.part({ kind: "bow", length: 0.71 }), 0.08));

test("ends the hair of the cello bow part at its frog and its head", () =>
  readObjects({ bow: AutoMovieArchetypeCello.part({ kind: "bow" }) }, ({ site }) => {
    const [frog, tip] = [site("bow", "hairFrog"), site("bow", "hairTip")];
    assertTriple(frog.at, [-0.28625, 0, 0], "hair at the frog");
    assertTriple(tip.at, [0.3442, 0, 0], "hair at the head");
    for (const end of [frog, tip]) {
      assertTriple(end.out, [0, -1, 0], "it faces the string");
      assertTriple(end.along, [1, 0, 0], "it runs to the tip");
    }
  }));

test("a stated endpin raises the cello's bouts while the bow spans the frog and head", () =>
  readObjects({
    cello: AutoMovieArchetypeCello.part({
      kind: "cello", endpinLength: 0.24, bodyLength: 0.76, upperBout: 0.36,
      build: { kneeContact: 0.14 }, kg: 3.9,
    }),
    bow: AutoMovieArchetypeCello.part({
      kind: "bow", length: 0.72, stickDiameter: 0.01, hairDrop: 0.02, frogLength: 0.06,
      build: { head: 1.1, screw: { length: 0.2, turn: 360 } }, kg: 0.082,
    }),
  }, ({ site, weigh }) => {
    assertTriple(site("cello", "leftUpperBout").at, [0.18, 0.8404, 0], "left knee");
    assertTriple(site("cello", "rightUpperBout").at, [-0.18, 0.8404, 0], "right knee");
    assertTriple(site("bow", "hairFrog").at, [-0.288, 0, 0], "12 mm screw and 60 mm frog");
    assertTriple(site("bow", "hairTip").at, [0.349, 0, 0], "11 mm head");
    assert.ok(Math.abs(weigh("cello").mass - 3.9) <= 1e-9);
    assert.ok(Math.abs(weigh("bow").mass - 0.082) <= 1e-9);
  }));

test("only a winding narrower than the bow stick declares a winding fit", () => {
  const { mass: kg, ...sizes } = AutoMovieArchetypeCello.REFERENCE.bow;
  for (const [windingBore, depth] of [
    [0.96, 0.00018], [1, undefined], [1.04, undefined],
  ] as const) {
    const bow = AutoMovieArchetypeCello.part({
      kind: "bow",
      ...sizes,
      kg,
      build: { windingBore },
    });
    const winding = bow.fits?.find(({ parts }) => parts.includes("winding"));
    assert.ok(winding);
    assert.deepEqual(winding.enabled, { operator: ">", left: 1, right: windingBore });
    assert.deepEqual(winding.depth, {
      operator: "*",
      left: { operator: "-", left: 1, right: windingBore },
      right: { operator: "*", left: 0.5, right: sizes.stickDiameter },
    });
    const tip = bow.fits?.find(({ parts }) => parts.includes("tipHead"));
    assert.ok(tip);
    assert.deepEqual(tip.parts, ["stick", "tipHead"]);
    assert.deepEqual(tip.depth, { operator: "*", left: 0.3, right: sizes.stickDiameter });
    if (depth !== undefined) {
      assertNear((1 - windingBore) * 0.5 * sizes.stickDiameter, depth, "winding overlap");
    }
    const windingLeaf = bow.uses.winding?.part;
    assert.ok(windingLeaf?.type === "leaf" && windingLeaf.element.shape.type === "tube");
    readObjects({ bow }, ({ compiler }) => {
      const scene = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "bow" },
        { type: "scene" },
      ));
      const ids = (name: string) => scene.parts.filter((part) => part.name === name).map(({ id }) => id);
      const stick = ids("stick");
      assert.ok(stick.length > 0 && ids("winding").length > 0);
      const fit = (piece: string) => scene.fits?.find(({ parts }) =>
        parts.some((id) => stick.includes(id)) && parts.some((id) => ids(piece).includes(id)));
      const tipFit = fit("tipHead");
      assert.ok(tipFit && tipFit.depth !== undefined);
      assertNear(tipFit.depth, 0.0027, "tip fit independent of winding");
      const wrapped = fit("winding");
      if (depth === undefined) assert.equal(wrapped, undefined);
      else {
        assert.ok(wrapped && wrapped.depth !== undefined);
        assertNear(wrapped.depth, depth, "winding overlap");
      }
    });
  }
});

test("keeps cello and bow valid across low and high detail while neckLength moves only the neck", () => {
  let ribs: readonly [number, number] | undefined;
  for (const neckLength of [0.28, 0.3]) {
    const cello = AutoMovieArchetypeCello.part({ kind: "cello", neckLength });
    assertPartDualDetail({ cello });
    assertPartDetail(cello, {
      ports: ["base"],
      state: { string2Peg: 90, string3Peg: -180 },
      label: `Cello ${neckLength}`,
    });
    for (const [key, holeCount, factor] of [
      ["body", 1, 0.9],
      ["back", 0, 0.05],
      ["belly", 2, 0.05],
    ] as const) {
      const leaf = cello.uses[key]?.part;
      assert.ok(leaf?.type === "leaf" && leaf.element.shape.type === "extrusion", key);
      assert.equal(leaf.element.shape.holes?.length ?? 0, holeCount, key);
      assert.equal(typeof leaf.element.shape.depth, "number", key);
      assertNear(leaf.element.shape.depth as number, factor * 0.12, `${key} depth`);
    }
    readObjects({ cello }, ({ extent, compiler }) => {
      const full = extent("cello");
      assert.ok(full.max.y - full.min.y > 0.755 + neckLength - 1e-3);
      const source = { type: "reference", target: "part-model", id: "cello" } as const;
      const solids = requireArchetypeFixture(compiler.model.product(source, { type: "solids" }));
      const ids = Object.keys(solids);
      const ribIds = ids.filter((id) => /(^|:)body($|:)/.test(id) && !id.includes("back") && !id.includes("belly"));
      const neckIds = ids.filter((id) => /(^|:)neck($|:)/.test(id));
      assert.ok(ribIds.length > 0, "rib body solid present");
      assert.ok(neckIds.length > 0, "neck solid present");
      const reader = requireArchetypeFixture(compiler.model.prepare(
        source,
        { tables: ["extent"], sites: [] },
      ));
      try {
        const neck = archetypeExtent(reader, "y", neckIds);
        assertNear(neck.size, neckLength, "neck span");
        const rib = archetypeExtent(reader, "y", ribIds);
        assert.ok(rib.high > rib.low && rib.size < 0.755, "ribs inset from bodyLength");
        ribs ??= [rib.low, rib.high];
        assertNear(rib.low, ribs[0], "rib bottom stays fixed");
        assertNear(rib.high, ribs[1], "rib top stays fixed");
      } finally {
        reader.close();
      }
    });
  }
  const bow = AutoMovieArchetypeCello.part({
    kind: "bow",
    frogLength: 0.06,
    stickDiameter: 0.01,
    build: { screw: { length: 0.25, turn: 360 }, screwRadius: 0.45 },
  });
  assertPartDualDetail({ bow });
  for (const screwTurn of [-360, 90, 360]) {
    assertPartDetail(bow, {
      ports: ["base"],
      state: { screwTurn },
      label: `CelloBow ${screwTurn}`,
    });
  }
});

test("exposes cello and bow build defaults and enforces legacy fit constraints", () => {
  assert.equal(AutoMovieArchetypeCello.BUILD.soundHole.across, 0.32);
  assert.equal(AutoMovieArchetypeCello.BOW_BUILD.windingBore, 0.96);
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "cello", waist: 0.3 }),
    /The waist is narrower than the upper bout\./,
  );
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "cello", lowerBout: 0.3 }),
    /The waist is narrower than the lower bout\./,
  );
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "cello", neckWidth: 0.024 }),
    /Four strings fit over the neck\./,
  );
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "cello", stringSpacing: 0.02 }),
    /The bridge stands between the sound holes\./,
  );
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "bow", frogLength: 0.3 }),
    /The winding ahead of the frog ends before the tip's head\./,
  );
  refusePart(
    AutoMovieArchetypeCello.part({ kind: "cello", ...{ hairDrop: 0.02 } /* an extra dimension from an inactive option must reach the compiler */ }),
    /Only an option that is not chosen has this measurement\./,
  );
});

test("gives the first cello string grip its full Euclidean length", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const built = buildPart(compiler, AutoMovieArchetypeCello.part({ kind: "cello" }));
    const grip = built.model.affordances.find(({ id }) => id === "string1" || id.endsWith(":string1"));
    assert.ok(grip?.surface?.type === "line", JSON.stringify(grip));
    const length = grip.surface.points.reduce((sum, { x, y, z }, index) => {
      const before = grip.surface!.type === "line" ? grip.surface!.points[index - 1] : undefined;
      return before === undefined ? 0 : sum + AutoMovieGeometryMath.hypot(x - before.x, y - before.y, z - before.z);
    }, 0);
    const expected = AutoMovieGeometryMath.hypot(0.0063, 0.69, 0.0765);
    assert.ok(Math.abs(length - expected) < 1e-9, `${length} vs ${expected}`);
  } finally {
    compiler.close();
  }
});
