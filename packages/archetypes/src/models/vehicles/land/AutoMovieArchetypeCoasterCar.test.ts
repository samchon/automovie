import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";


import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readModelAndPart } from "../../../internal/test/archetypes/readModelAndPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoasterCar } from "./AutoMovieArchetypeCoasterCar";

test("a coaster car keeps its seat, boarding step and wheels at the stated sizes", () => {
  const colors = { shell: "#153040", steel: "#7799cc", upholstery: "#773322", wheels: "#ccbbaa" };
  const sizes: AutoMovieArchetypeCoasterCar.ICar = {
    width: 1.4, length: 2, floorHeight: 0.42, seatWidth: 0.64, seatDepth: 0.5,
    seatHeight: 0.4, backHeight: 0.52, seatAside: 0.08, panelHeight: 0.32,
    boardingDepth: 0.9, wheelDiameter: 0.24, wheelWidth: 0.06, lapHeight: 0.22,
    restraint: true, mass: 180, colors,
    build: { wheelbase: 0.7, seatBehind: 0.25, threshold: 0.24, boardingAhead: 0.15 },
  };
  readModelAndPart(AutoMovieArchetypeCoasterCar.create(undefined, "ride", sizes), AutoMovieArchetypeCoasterCar.part(sizes), ({ model, site, source }) => {
    assertNear(model.properties!.mass, 180, source);
    assertTriple(site("running"), [0, 0, 0], source);
    assertTriple(site("seat"), [-0.08, 0.82, 0], source);
    assertTriple(site("boarding"), [0.58, 0.42, 0.15], source);
    assertTriple(site("restraintBar"), [-0.08, 1.04, -0.05], source);
    for (const [name, width, depth] of [["seat", 0.64, 0.5], ["boarding", 0.24, 0.9]] as const) {
      const surface = model.affordances.find(({ id }) => id === name)?.surface;
      assert.ok(surface?.type === "patch", `${source} ${name}`);
      assert.equal(surface.outline.length, 4);
      const corners = surface.outline.map(({ x, z }) => [
        x + (surface.frame?.position.x ?? 0),
        z + (surface.frame?.position.z ?? 0),
      ]);
      const edges = name === "seat" ? [-depth, 0] : [-depth / 2, depth / 2];
      assert.deepEqual(
        new Set(corners),
        new Set(edges.flatMap((z) => [[-width / 2, z], [width / 2, z]])),
        `${source} ${name} support`,
      );
    }
    const paint = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
    const pieces = (color: string) =>
      model.parts.filter((part) => paint.get(part.material ?? "") === color);
    const shell = AutoMovieGeometryModel.restExtent(pieces(colors.shell));
    assertTriple([shell.max.x, shell.max.y, shell.max.z], [0.7, 0.74, 1], source);
    assertTriple([shell.min.x, shell.min.y, shell.min.z], [-0.7, 0.03, -1], source);
    const upholstery = AutoMovieGeometryModel.restExtent(pieces(colors.upholstery));
    assertNear(upholstery.max.y, 1.34, "back height");
    assertNear(upholstery.min.z, -0.565, `${source} back straddles the rear edge of the seat`);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const wheels = pieces(colors.wheels).filter((part) => {
        const at = part.transform!.translation;
        return side * at.x > 0 && end * at.z > 0;
      });
      assert.ok(wheels.length > 0, source);
      const { min, max } = AutoMovieGeometryModel.restExtent(wheels);
      assertTriple([min.y, max.y, max.x - min.x], [0, 0.24, 0.06], "wheel");
      assertTriple([(min.x + max.x) / 2, 0, (min.z + max.z) / 2], [side * 0.67, 0, end * 0.7], "track");
    }
  });
});

test("a coaster car without a restraint ignores lap height and has no restraint grip", () => {
  const sizes = { restraint: false, lapHeight: -1, mass: 180 };
  readModelAndPart(AutoMovieArchetypeCoasterCar.create(undefined, "open", sizes), AutoMovieArchetypeCoasterCar.part(sizes), ({ model, site, source }) => {
    assert.equal(model.affordances.some(({ id }) => id === "restraintBar"), false, source);
    assertTriple(site("seat"), [-0.04, 0.81, 0.025], source);
    assertNear(model.properties!.mass, 180, source);
  });
});

for (const [size, inside, outside, reason] of [
  ["seatAside", 0.23, 0.25, /far side's panel/],
  ["seatWidth", 0.82, 0.86, /threshold's edge/],
  ["boardingDepth", 0.84, 0.88, /behind the car's front/],
  ["seatDepth", 1.04, 1.06, /back stands on the floor/],
] as const)
  test(`a coaster car admits only a fitting ${size} in either declaration`, () => {
    const fits = { [size]: inside, mass: 180 };
    readModelAndPart(AutoMovieArchetypeCoasterCar.create(undefined, "inside", fits), AutoMovieArchetypeCoasterCar.part(fits), ({ site, source }) => {
      assertTriple(site("boarding"), [0.48, 0.38, 0.16], source);
      assertTriple(site("seat"), [
        size === "seatAside" ? -inside : -0.04,
        0.81,
        size === "seatDepth" ? 0.32 : 0.025,
      ], source);
    });
    const over = { [size]: outside, mass: 180 };
    assert.throws(() => prepareArchetype(AutoMovieArchetypeCoasterCar.create(undefined, "outside", over)), reason);
    refusePart(AutoMovieArchetypeCoasterCar.part(over), reason);
  });

test("a wider lap mounting moves both steel arms and leaves the seat in place", () => {
  const colors = { shell: "#337733", steel: "#bb9900", upholstery: "#113355", wheels: "#663300" };
  const car = (beside: number) => AutoMovieArchetypeCoasterCar.part({
    restraint: true, colors, seatWidth: 0.6, seatAside: 0,
    build: { lap: { ...AutoMovieArchetypeCoasterCar.CAR_BUILD.lap, beside } },
  });
  const cars = { narrow: car(0.03), wide: car(0.08) };
  readObjects(cars, ({ compiler, site }) => {
    for (const [id, reach] of [["narrow", 0.35], ["wide", 0.4]] as const) {
      const model = requireArchetypeFixture(compiler.parts.appearance(id));
      const paint = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
      // A single wheel can occupy several convex cells. Count the authored occurrences
      // and require every cell of each occurrence to have its finish.
      const { occurrences, controls } = requireArchetypeFixture(
        AutoMovieGeometryModel.assemblePart({ id, root: AutoMovieArchetypePart.use(cars[id]) }),
      );
      const pieces = new Map(model.parts.map((part) => [part.id, part]));
      const bodies = occurrences.filter(({ partIds }) => partIds.length > 0).map(({ partIds }) =>
        partIds.map((key) => {
          const part = pieces.get(key);
          assert.ok(part, key);
          return part;
        }));
      const colored = (hex: string) => bodies.filter((body) =>
        body.every((part) => paint.get(part.material ?? "") === hex));
      assert.equal(colored(colors.shell).length, 4);
      assert.equal(colored(colors.upholstery).length, 3);
      assert.equal(colored(colors.wheels).length, 4);
      const steel = colored(colors.steel);
      assert.equal(steel.length, 4);
      const arms = steel.filter((body) => AutoMovieGeometryModel.restExtent(body).max.y > 0.38);
      assert.equal(arms.length, 2);
      const { min, max } = AutoMovieGeometryModel.restExtent(arms.flat());
      assert.ok(Math.abs(max.x - reach) < 1e-6 && Math.abs(min.x + reach) < 1e-6);
      const bars = colored(colors.upholstery).filter((body) =>
        AutoMovieGeometryModel.restExtent(body).min.y > 0.9);
      assert.equal(bars.length, 1);
      const bar = bars[0]!.map((part) => part.id);
      const publication = requireArchetypeFixture(compiler.model.compile({ target: "part-model", id }));
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      for (const restraint of [0, 30, 60]) {
        const grip = site(id, "restraintBar", { restraintRelease: 1, restraint });
        const radians = restraint * Math.PI / 180;
        const c = Math.cos(radians);
        const s = Math.sin(radians);
        // The grip starts 590 mm above the pivot and 370 mm behind it.
        const y = 0.4 + 0.59 * c + 0.37 * s;
        const z = 0.345 + 0.59 * s - 0.37 * c;
        assertTriple(grip.at, [0, y, z], "grip centre");
        assertTriple(grip.along, [1, 0, 0], "across the seat");
        assertTriple(grip.out, [0, c, s], "grip normal");
        const state = { [controls["restraint"]!.target]: [restraint] };
        // The unweighted bar has a drawing even when the car has no colliders.
        const extent = (axis: "x" | "y" | "z") => requireArchetypeFixture(reader.read({
          type: "extent", state, parts: bar, along: { x: 0, y: 0, z: 0, [axis]: 1 },
        }));
        const across = extent("x");
        const vertical = extent("y");
        const depth = extent("z");
        const middleY = (vertical.min + vertical.max) / 2;
        const middleZ = (depth.min + depth.max) / 2;
        assertTriple([across.min, middleY, middleZ], [0.02 - reach, y, z], "right bar end");
        assertTriple([across.max, middleY, middleZ], [reach - 0.02, y, z], "left bar end");
      }
    }
    assert.deepEqual(site("narrow", "seat"), site("wide", "seat"));
  });
});

test("the stated overhead wheel clearance is required below the floor", () => {
  const car = (above: number) => AutoMovieArchetypeCoasterCar.part({
    floorHeight: 0.375, wheelDiameter: 0.25,
    build: { floor: 0.1, wheelRoom: { above, beside: 0.01 } },
  });
  readObjects({ fits: car(0.024) }, ({ site }) => {
    assert.ok(Math.abs(site("fits", "boarding").at[1] - 0.375) < 1e-9);
  });
  refusePart(car(0.026), /wheels turn under the floor/);
});
