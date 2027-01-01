import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

const PEGS: readonly string[] = [1, 2, 3, 4].map((n) => `string${n}Peg`);

// From the end button at 1.03 bodies to the scroll, whose middle stands 74.1 mm beyond the nut. The
// strings cross the bridge 33 mm over a body of 30 mm ribs between two plates.
test("lays the violin part on its back with its strings and pegs", () =>
  assertObjectPart(AutoMovieArchetypeViolin.part(), {
    kg: 0.45,
    size: [0.589975, 0.071371, 0.206],
    tolerance: 2e-3,
    bare: PEGS,
  }));

test("weighs a violin part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeViolin.part({ bodyLength: 0.355 }), 0.45));

test("stops a string of the violin part an octave up at half its length for either hand", () =>
  readObjects(
    { right: AutoMovieArchetypeViolin.part(), left: AutoMovieArchetypeViolin.part({ handed: "left" }), quarter: AutoMovieArchetypeViolin.part({ size: "1/4" }) },
    ({ site }) => {
      // The string leaves the bridge at x = -0.189, 71.37135 mm high and 17 mm aside, and ends on
      // the nut face at x = 0.138, 47.12635 mm high (0.05 bridge height above the board) and
      // 8.25 mm aside. Halfway: x = -0.0255, y = 0.05924885, z = 0.012625.
      const octave = [-0.0255, 0.05924885, 0.012625] as const;
      assertTriple(site("right", "string1Stop12").at, octave, "right first string");
      assertTriple(site("left", "string4Stop12").at, octave, "left fourth string");
      const mirrored = [octave[0], octave[1], -octave[2]] as const;
      assertTriple(site("right", "string4Stop12").at, mirrored, "right fourth string");
      assertTriple(site("left", "string1Stop12").at, mirrored, "left first string");
      assertTriple(
        site("right", "string1Stop12").along,
        [0.99690775, -0.07391446, -0.026675666],
        "it runs along the string toward the nut",
        1e-5,
      );
      assertTriple(
        site("right", "string1Stop12").out,
        [0.073940772, 0.997262635, 0],
        "it faces out of the belly",
        1e-5,
      );
      assertTriple(site("right", "string1").at, octave, "first string grip center");
      assertTriple(site("right", "string1").along, [0.99690775, -0.07391446, -0.026675666], "first string grip along", 1e-5);
      assertTriple(site("right", "string1").out, [0.073940772, 0.997262635, 0], "first string grip out", 1e-5);
      // The board covers 0.826 of the string, and the bow crosses half way along the rest.
      const [bow] = site("right", "string1Bow").at;
      assertTriple([bow, 0, 0], [-0.189 + 0.087 * 0.327, 0, 0], "bow");
      assertTriple(site("right", "string1Bow").at, [-0.160551, 0.069262035, 0.01623875], "bow on the string line");
      const [stop] = site("quarter", "string1Stop12").at;
      assertTriple([stop, 0, 0], [0.106 - 0.267 / 2, 0, 0], "octave of a quarter size");
    },
  ));

test("turns each peg of the violin part alone", () => assertTurnsAlone(AutoMovieArchetypeViolin.part(), PEGS));

test("a different scale moves the octave and the end of the fingerboard", () =>
  readObjects({
    fiddle: AutoMovieArchetypeViolin.part({
      neck: 0.13, scale: 0.32, bridgeSpacing: 0.035, nutSpacing: 0.017,
      build: { neck: { ...AutoMovieArchetypeViolin.BUILD.neck, length: 0.8 } }, kg: 0.49,
    }),
  }, ({ site, weigh }) => {
    // The bridge is 190 mm behind the neck root. The board leaves 64 mm free.
    assert.ok(Math.abs(site("fiddle", "string1Stop12").at[0] + 0.03) < 1e-9);
    assert.ok(Math.abs(site("fiddle", "string1Bow").at[0] + 0.158) < 1e-9);
    assert.ok(Math.abs(weigh("fiddle").mass - 0.49) <= 1e-9);
  }));

test("violin carries a hollow rib and two sound-hole openings on the belly alone", () => {
  const depth = 0.034;
  const part = AutoMovieArchetypeViolin.part({
    rib: 0.9 * depth,
    waist: 0.11,
    build: { plate: 0.05, soundHole: { across: 0.32, width: 0.04, length: 0.17 } },
    kg: 0.45,
  });
  for (const [key, count, factor] of [
    ["body", 1, 0.9],
    ["back", 0, 0.05],
    ["belly", 2, 0.05],
  ] as const) {
    const leaf = part.uses[key]?.part;
    assert.ok(leaf?.type === "leaf" && leaf.element.shape.type === "extrusion", key);
    assert.equal(leaf.element.shape.holes?.length ?? 0, count, key);
    assert.equal(typeof leaf.element.shape.depth, "number", key);
    assert.ok(Math.abs((leaf.element.shape.depth as number) - factor * depth) < 1e-9, key);
  }
});

test("raises the nut with the string clearance and keeps the board gap on both sizes", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [params, rib, bridgeHeight, fingerboard] of [
      [{}, 0.03, 0.033, 0.0245],
      [{ size: "1/2" as const }, 0.028, 0.03, 0.021],
    ] as const) {
      const built = buildPart(compiler, AutoMovieArchetypeViolin.part(params));
      const ids = (name: string) => built.model.parts
        .filter(({ id }) => id === name || id.endsWith(":" + name))
        .map(({ id }) => id);
      const reader = requireArchetypeFixture(compiler.model.prepare(
        { target: "part-model", id: "thing" },
        { tables: ["extent", "gap"], sites: [] },
      ));
      const nut = archetypeExtent(reader, "y", ids("nut"));
      const string = archetypeExtent(reader, "y", ids("string1"));
      const board = archetypeExtent(reader, "y", ids("fingerboard"));
      const nutX = archetypeExtent(reader, "x", ids("nut"));
      const stringX = archetypeExtent(reader, "x", ids("string1"));
      const neckX = fingerboard === 0.0245 ? 0.138 : 0.114;
      const scaleX = fingerboard === 0.0245 ? 0.327 : 0.287;
      const bridgeSpacingX = fingerboard === 0.0245 ? 0.034 : 0.028;
      const strRX = (0.07 * bridgeSpacingX) / 6;
      const nutSpacingX = fingerboard === 0.0245 ? 0.0165 : 0.0135;
      const rise = bridgeHeight * 0.95 - 0.29 * fingerboard;
      const lateral = 0.5 * (bridgeSpacingX - nutSpacingX);
      const expectedLength = AutoMovieGeometryMath.hypot(scaleX, rise, lateral);
      const endReach = strRX * (AutoMovieGeometryMath.hypot(rise, lateral) / expectedLength);
      assert.ok(Math.abs(nutX.low - neckX) < 1e-9, `nut starts at neck ${nutX.low} vs ${neckX}`);
      assert.ok(stringX.high >= nutX.low - 1e-9 && stringX.high - nutX.low <= endReach + 1e-9,
        `string end ${stringX.high} vs nut ${nutX.low} (reach ${endReach})`);
      const bodyTop = rib / (1 - 2 * 0.105);
      const boardT = 0.29 * fingerboard;
      const oldNutTop = bodyTop + boardT + 0.05 * bridgeHeight;
      const span = AutoMovieGeometryMath.hypot(rise, lateral);
      const nutTop = bodyTop + boardT + 0.05 * bridgeHeight + strRX * (1 - lateral / span);
      assert.ok(Math.abs(nut.high - nutTop) < 1e-9, `${JSON.stringify(params)} nut top ${nut.high} vs ${nutTop}`);
      assert.ok(string.low - board.high >= 0.0005, `${JSON.stringify(params)} board gap ${string.low - board.high}`);
      const facetingAllowance = strRX * (1 - AutoMovieGeometryMath.cos(Math.PI / 20));
      // 1e-12 m: binary64 eps 2.22e-16 times ~1e4 accumulated metre-scale operations.
      const numericalError = 1e-12;
      const outerRatio = lateral / span;
      for (const [number, share] of [[1, 0.5], [2, 1 / 6], [3, -1 / 6], [4, -0.5]] as const) {
        const run = Math.abs(share) * (bridgeSpacingX - nutSpacingX);
        const ratioAt = (height: number) => run / AutoMovieGeometryMath.hypot(height, run);
        // Independently bisect r*(outerRatio - run/span(rise+drop)) = drop.
        let low = 0;
        let high = strRX;
        for (let step = 0; step < 80; ++step) {
          const mid = (low + high) / 2;
          const residual = strRX * (outerRatio - ratioAt(rise + mid)) - mid;
          if (residual > 0) low = mid; else high = mid;
        }
        const drop = (low + high) / 2;
        const correctedRise = rise + drop;
        const normalLength = AutoMovieGeometryMath.hypot(scaleX * correctedRise, correctedRise * correctedRise + run * run);
        const along = {
          x: (scaleX * correctedRise) / normalLength,
          y: -(correctedRise * correctedRise + run * run) / normalLength,
          z: 0,
        };
        const nutExtent = reader.read({ type: "extent", state: {}, parts: ids("nut"), geometry: "solids", along });
        const stringExtent = reader.read({ type: "extent", state: {}, parts: ids(`string${number}`), geometry: "solids", along });
        assert.ok(nutExtent.success && stringExtent.success, JSON.stringify({ nutExtent, stringExtent }));
        const clearance = nutExtent.value.min - stringExtent.value.max;
        assert.ok(clearance >= -numericalError,
          `${JSON.stringify(params)} string${number} penetrates nut by ${-clearance}`);
        assert.ok(clearance <= facetingAllowance + numericalError,
          `${JSON.stringify(params)} string${number} clearance ${clearance} above ${facetingAllowance}`);
        const gripLine = built.model.affordances.find(({ id }) => id === `string${number}` || id.endsWith(`:string${number}`));
        assert.ok(gripLine?.surface?.type === "line", JSON.stringify(gripLine));
        const local = [...gripLine.surface.points].sort((a, b) => b.x - a.x)[0]!;
        const q = gripLine.frame.rotation;
        const v = { x: local.x, y: 0, z: local.z ?? 0 };
        const cross = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => ({
          x: a.y * b.z - a.z * b.y,
          y: a.z * b.x - a.x * b.z,
          z: a.x * b.y - a.y * b.x,
        });
        const qv = { x: q.x, y: q.y, z: q.z };
        const c1 = cross(qv, v);
        const c2 = cross(qv, c1);
        const rotated = {
          x: v.x + 2 * (q.w * c1.x + c2.x),
          y: v.y + 2 * (q.w * c1.y + c2.y),
          z: v.z + 2 * (q.w * c1.z + c2.z),
        };
        const nutEnd = {
          x: gripLine.frame.translation.x + rotated.x,
          y: gripLine.frame.translation.y + rotated.y,
          z: gripLine.frame.translation.z + rotated.z,
        };
        const expectedNutY = oldNutTop + strRX - drop;
        assert.ok(Math.abs(nutEnd.y - expectedNutY) < 1e-12, `string${number} endpoint y ${nutEnd.y} vs ${expectedNutY}`);
        assert.ok(Math.abs(nutEnd.x - neckX) < 1e-12 && Math.abs(nutEnd.z - share * nutSpacingX) < 1e-12);
        const spanValue = AutoMovieGeometryMath.hypot(correctedRise, run);
        const stringRatio = run / spanValue;
        assert.ok(Math.abs(nutEnd.y - strRX * stringRatio - nutTop) < 1e-12, `string${number} tangent`);
        const contactZ = nutEnd.z + Math.sign(share) * strRX * (correctedRise / spanValue);
        assert.ok(Math.abs(contactZ) <= fingerboard / 2 + 1e-12, `string${number} contact z ${contactZ} outside nut`);
        const gap = reader.read({ type: "gap", state: {}, from: ids(`string${number}`), to: ids("nut") });
        assert.ok(gap.success, JSON.stringify(gap));
        assert.ok(gap.value.metres <= facetingAllowance + numericalError,
          `${JSON.stringify(params)} string${number} nut gap ${gap.value.metres} above ${facetingAllowance}`);
        const boardGap = reader.read({ type: "gap", state: {}, from: ids(`string${number}`), to: ids("fingerboard") });
        assert.ok(boardGap.success, JSON.stringify(boardGap));
        assert.ok(boardGap.value.metres >= 0.0005,
          `${JSON.stringify(params)} string${number} board gap ${boardGap.value.metres}`);
      }
      const grip = built.model.affordances.find(({ id }) => id === "string1" || id.endsWith(":string1"));
      assert.ok(grip?.surface?.type === "line", JSON.stringify(grip));
      const gripLength = grip.surface.points.reduce((length, { x, y, z }, index) => {
        const before = grip.surface!.type === "line" ? grip.surface!.points[index - 1] : undefined;
        return before === undefined ? 0 : length + AutoMovieGeometryMath.hypot(x - before.x, y - before.y, z - before.z);
      }, 0);
      assert.ok(Math.abs(gripLength - expectedLength) < 1e-9,
        `${JSON.stringify(params)} grip length ${gripLength} vs ${expectedLength}`);
    }
  } finally {
    compiler.close();
  }
});

test("handles equal spacings with zero rise and reversed string taper", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const params of [
      { bridgeHeight: 0.0116, fingerboard: 0.038, bridgeSpacing: 0.0165, nutSpacing: 0.0165 },
      { bridgeSpacing: 0.016, nutSpacing: 0.020 },
    ]) {
      const built = buildPart(compiler, AutoMovieArchetypeViolin.part(params));
      assert.deepEqual(built.told, [], JSON.stringify(params));
      const ids = (name: string) => built.model.parts
        .filter(({ id }) => id === name || id.endsWith(":" + name))
        .map(({ id }) => id);
      const reader = requireArchetypeFixture(compiler.model.prepare(
        { target: "part-model", id: "thing" },
        { tables: ["gap"], sites: [] },
      ));
      const strR = (0.07 * params.bridgeSpacing) / 6;
      const sagitta = strR * (1 - AutoMovieGeometryMath.cos(Math.PI / 20));
      for (let number = 1; number <= 4; ++number) {
        const boardGap = reader.read({ type: "gap", state: {}, from: ids(`string${number}`), to: ids("fingerboard") });
        assert.ok(boardGap.success, JSON.stringify(boardGap));
        assert.ok(boardGap.value.metres >= 0.0005, `string${number} board gap ${boardGap.value.metres}`);
        const nutGap = reader.read({ type: "gap", state: {}, from: ids(`string${number}`), to: ids("nut") });
        assert.ok(nutGap.success, JSON.stringify(nutGap));
        assert.ok(nutGap.value.metres <= sagitta + 1e-12, `string${number} nut gap ${nutGap.value.metres}`);
      }
    }
  } finally {
    compiler.close();
  }
});
