import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readModelAndPart } from "../../../internal/test/archetypes/readModelAndPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMakeupItem as Makeup } from "./AutoMovieArchetypeMakeupItem";

type Point = readonly [number, number, number];

/** Measure sections along the inclined axis established by two independent contact sites. */
function profile(origin: Point, tip: Point, length: number) {
  const dy = tip[1] - origin[1];
  const dz = tip[2] - origin[2];
  assertNear(Math.hypot(dy, dz), length, "distance between contacts");
  assert.ok(dz > 0);
  return (points: readonly IAutoMovieVector3[]) => {
    const samples = points.map(({ x, y, z }) => {
      const up = y - origin[1];
      const ahead = z - origin[2];
      return {
        along: (up * dy + ahead * dz) / length,
        radius: Math.hypot(x, (up * dz - ahead * dy) / length),
      };
    });
    const stations = samples.map(({ along }) => along);
    const at = (station: number) =>
      samples.filter(({ along }) => Math.abs(along - station) < 1e-8).map(({ radius }) => radius);
    return {
      start: Math.min(...stations), end: Math.max(...stations),
      radius: Math.max(...samples.map(({ radius }) => radius)),
      outer: (station: number) => Math.max(...at(station)),
      inner: (station: number) => Math.min(...at(station)),
      samples,
    };
  };
}

const brush = {
  kind: "makeupBrush", handleLength: 0.12, handleDiameter: 0.014, buttDiameter: 0.01,
  ferruleLength: 0.03, ferruleDiameter: 0.012, bristleLength: 0.05, bristleDiameter: 0.036,
  build: { belly: 0.4 }, colors: { handle: "#342614", ferrule: "#8f7a53", bristles: "#623345" },
} as const;

for (const [belly, tip] of [[0.02, 0.008], [0.035, 0.008], [0.02, 0.014]] as const)
  test(`shapes a makeup brush with the belly at ${belly} and a ${tip} tip`, () => {
    const own = { ...brush, bristleBelly: belly, bristleTip: tip };
    readModelAndPart(Makeup.create({ ...own, mass: 0.056 }), Makeup.part({ ...own, kg: 0.056 }),
      ({ model, piece, site, source }) => {
        assertNear(model.properties!.mass, 0.056, source);
        const section = profile(site("grip"), site("tip"), 0.14);
        const handle = piece("handle", brush.colors.handle);
        const wood = section(handle);
        assertTriple([wood.start, wood.end, wood.outer(-0.012)], [-0.06, 0.06, 0.007], "handle swell");
        assertNear(wood.outer(-0.06), 0.005, "butt");
        const metal = section(piece("ferrule", brush.colors.ferrule));
        assertTriple([metal.start, metal.end, metal.radius], [0.06, 0.09, 0.006], "ferrule");
        const bristles = piece("bristles", brush.colors.bristles);
        const head = section(bristles);
        assertTriple([head.start, head.end, head.radius], [0.09, 0.14, 0.018], "bristles");
        assertNear(head.outer(0.09), metal.radius, "bristles meet ferrule");
        assertNear(head.outer(0.09 + belly), 0.018, "widest hairs");
        assertNear(head.outer(0.14), tip / 2, "cut at tip");
        for (const points of [handle, bristles])
          assertNear(Math.min(...points.map(({ y }) => y)), 0, "rests on the table");
        if (source === "part") {
          const dome = head.samples.filter(({ along }) => along > 0.09 + belly + 1e-8 && along < 0.14 - 1e-8);
          assert.ok(dome.length, "rounded between belly and tip");
          for (const { along, radius } of dome) {
            const x = (radius - tip / 2) / (0.018 - tip / 2);
            const y = (along - 0.09 - belly) / (0.05 - belly);
            assertNear(x * x + y * y, 1, "elliptical bristle outline");
          }
        }
      });
  });

const cap = { capDiameter: 0.02, capLength: 0.04, wallThickness: 0.002 };
const wand = {
  kind: "mascaraWand", ...cap, skirtDepth: 0.016, stemLength: 0.05, stemDiameter: 0.003,
  brushLength: 0.03, brushDiameter: 0.01,
  build: { belly: 0.4, tip: 0.6, root: 0.075, end: { radius: 0.7, length: 0.125 } },
  colors: { cap: "#653268", rod: "#928776", brush: "#281828" },
} as const;

test("fits a mascara wand through the neck and seats its skirt above the tube shoulder", () => {
  const tube = {
    kind: "mascaraTube", ...cap, tubeLength: 0.085, tubeDiameter: 0.022, neckLength: 0.013,
    colors: { tube: "#5f3045", mascara: "#190e15" }, mascara: { level: 0.6, density: 980 },
  } as const;
  readModelAndPart(Makeup.create({ ...tube, mass: 0.024 }), Makeup.part({ ...tube, kg: 0.024 }),
    ({ model, site, piece, source, outputs, fills }) => {
      assertNear(model.properties!.mass, 0.024, "tube without contents");
      assertTriple(site("wandSeat"), [0, 0.085, 0], "shoulder");
      assertTriple(site("tubeBody"), [0, 0.0425, 0], "tube grip");
      const neck = piece("neck", tube.colors.tube);
      const radii = neck.map(({ x, z }) => Math.hypot(x, z));
      assertTriple([Math.min(...radii), Math.max(...radii), Math.max(...neck.map(({ y }) => y))],
        [0.006, 0.008, 0.098], "neck and mouth");
      const wall = piece("tube", tube.colors.tube);
      assertNear(Math.max(...wall.map(({ x }) => x)), 0.011, "tube outside");
      const room = source === "create" ? "mascaraRoom" : "contents";
      const paste = piece(room, tube.colors.mascara);
      const y = paste.map((point) => point.y);
      assertTriple([Math.min(...y), Math.max(...y), Math.max(...paste.map(({ x }) => x))],
        [0.002, 0.083, 0.009], "fill volume inside the walls");
      const [output, ...others] = outputs;
      assert.deepEqual(others, []);
      assert.ok(output?.to.type === "fill");
      const cell = model.parts.find(({ name }) => name === room);
      assert.deepEqual([output.channel, output.to.part, output.to.share, output.to.density, output.to.repose],
        ["filling", cell?.id, 0.6, 980, 90]);
      assert.equal(fills.length, 1);
      const fill = fills[0]!;
      assert.equal(fill.part, cell?.id);
      assert.equal(fill.share, 0.6);
      assert.deepEqual(fill.channels, [{ id: "filling", factor: 1 }]);
      // The contents occupy the polygonal room. Sum the triangles of its upper rim.
      const rim = paste.filter(({ x, y, z }) => y > 0.08299 && Math.hypot(x, z) > 0.00899)
        .sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
      const area = rim.reduce((sum, point, i) => {
        const next = rim[(i + 1) % rim.length]!;
        return sum + (point.x * next.z - point.z * next.x) / 2;
      }, 0);
      assert.ok(area > 0);
      assert.equal(fill.rows[0]?.share, 0);
      assert.equal(fill.rows.at(-1)?.share, 1);
      for (const { share, mass } of fill.rows) {
        assertNear(mass.mass, 980 * area * 0.081 * share, "mass at " + share);
        if (share > 0) assertNear(mass.centerOfMass.y, 0.002 + 0.0405 * share, "balance at " + share);
      }
    });
  readModelAndPart(Makeup.create({ ...wand, tubeLength: 0.085, mass: 0.011 }), Makeup.part({ ...wand, kg: 0.011 }),
    ({ model, site, piece }) => {
      assertNear(model.properties!.mass, 0.011, "wand");
      const seat = site("seat");
      const section = profile(seat, site("wandTip"), 0.08);
      const skirt = section(piece("capSkirt", wand.colors.cap));
      assertTriple([skirt.start, skirt.end, skirt.inner(0)], [-0.016, 0, 0.008], "skirt seats over neck");
      const handle = section(piece("cap", wand.colors.cap));
      assertTriple([handle.start, handle.end, handle.outer(-0.04)], [-0.04, -0.016, 0.007], "closed end");
      assertNear(handle.outer(-0.035), 0.01, "end rounding");
      const grip = site("capGrip");
      assertNear(Math.hypot(grip[1] - seat[1], grip[2] - seat[2]), 0.028, "solid cap grip");
      const stem = section(piece("stem", wand.colors.rod));
      assertTriple([stem.start, stem.end, stem.radius], [-0.019, 0.05, 0.0015], "rod held inside cap");
      const head = section(piece("brush", wand.colors.brush));
      assertTriple([head.start, head.end, head.radius], [0.05, 0.08, 0.005], "1 mm free at mouth");
      assertNear(head.outer(0.062), 0.005, "widest whorl");
      assertNear(head.outer(0.08), 0.003, "last whorl");
    });
});

test("reports both wand fit failures and preserves the measured hairs and tube length", () => {
  const result = archetypeFamilyCompiler.model.compile(Makeup.create({
    ...wand, tubeLength: 0.081, brushDiameter: 0.013, mass: 0.011,
  }));
  const faults = requireDrawnFaults(result);
  assert.deepEqual(faults.map(({ reason }) => reason), [
    "The rod and brush fit inside the shut tube.",
    "The brush passes through the neck.",
  ]);
  assert.ok(result.value);
  const { dimensions } = result.value.model;
  assert.equal(dimensions.tubeLength, 0.081);
  assert.equal(dimensions.brushDiameter, 0.013);
});

const pigment = { r: 0.49, g: 0.14, b: 0.21 };
for (const [kind, channel, head, tip, grip, give] of [
  ["makeupBrush", "powder", "bristles", "tip", "grip", 0.008],
  ["mascaraWand", "mascara", "brush", "wandTip", "capGrip", 0.003],
] as const)
  test(`keeps the ${channel} coat on the ${kind} as its hairs bend in both directions`, () => {
    const item = prepareArchetype(Makeup.create(kind === "makeupBrush"
      ? { ...brush, mass: 0.056, give, powder: pigment }
      : { ...wand, tubeLength: 0.085, mass: 0.011, give, mascara: pigment }),
    { tables: ["pose"] });
    const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(item.publication, { type: "scene" }));
    const target = scene.outputs?.find((output) => output.channel === channel)?.to;
    assert.ok(target?.type === "material");
    const coat = scene.materials.find(({ id }) => id === target.material);
    assert.ok(coat);
    const { r, g, b } = coat.baseColor;
    assert.deepEqual({ r, g, b }, pigment);
    assert.equal(coat.opacity, 0);
    const origin = item.site(tip);
    const hold = item.site(grip);
    for (const lean of [-1, -0.5, 0, 0.5, 1]) {
      const state = { lean: [lean] };
      const end = item.site(tip, state);
      const distance = Math.hypot(end.x - origin.x, end.y - origin.y, end.z - origin.z);
      // The multi-hinge bend solves tip displacement to 0.4% of the requested travel.
      if (Math.abs(lean) === 1)
        assert.ok(Math.abs(distance - give) <= 0.004 * give, `tip travelled ${distance} m for ${give} m`);
      else if (lean !== 0) assert.ok(distance > 0 && distance < give, "partial bend");
      if (lean !== 0) assert.ok((end.y - origin.y) * lean < 0, "positive lean bends down");
      assert.deepEqual(item.site(grip, state), hold);
      const { parts } = requireArchetypeFixture(item.reader.read({ type: "pose", state }));
      const hairs = parts.filter(({ name }) => name === head);
      const coating: typeof parts = parts.filter(({ material }) => material === coat.id);
      assert.ok(hairs.length > 0);
      assert.deepEqual(coating.map(({ transform }) => transform), hairs.map(({ transform }) => transform));
    }
  });
