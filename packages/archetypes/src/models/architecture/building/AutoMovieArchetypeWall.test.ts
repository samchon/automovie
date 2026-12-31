import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BREACHING } from "../../../executable/cases/internal/BREACHING";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../core/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeWall } from "./AutoMovieArchetypeWall";

for (const kind of ["low", "full"] as const)
  test(`high detail leaves the ${kind} wall's ledge at its stated height`, () => {
    const params = { ...AutoMovieArchetypeWall.REFERENCE[kind], kind };
    const part = AutoMovieArchetypeWall.part(params);
    assertPartDetail(part, {
      ports: kind === "low" ? ["face", "top", "seat"] : ["face", "top"],
      label: `wall-${kind}`,
    });
    const fixture = openPartFixture({ high: { part, detail: "high" } });
    try {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance("high"));
      const wall = appearance.parts[0]!;
      assert.ok(wall.geometry.type === "mesh");
      const p = wall.geometry.mesh.positions;
      const ledge = fixture.port("high", "top").at[1];
      let front = 0;
      const groove: number[] = [];
      for (let i = 0; i < p.length; i += 3) {
        const height = (p[i + 1]! + (wall.transform?.translation.y ?? 0)) / ledge;
        if (height > 0.895 && height < 0.92) groove.push(Math.abs(p[i + 2]!));
      }
      assert.ok(Math.abs(2 * Math.max(...groove) - 0.96 * params.thickness) <= 1e-6);
      for (let i = 0; i < p.length; i += 3)
        if (Math.abs(p[i + 1]! + (wall.transform?.translation.y ?? 0) - ledge) <= 1e-6)
          front = Math.max(front, p[i + 2]!);
      assert.ok(Math.abs(front - params.thickness / 2) <= 1e-6);
    } finally {
      fixture.close();
    }
  });

test("keeps the ledge but offers a seat only on the chosen wall forms", () => {
  const size = { length: 2.4, height: 0.55, thickness: 0.4, mass: 520 };
  for (const [choice, seated] of [
    [{ kind: "full" }, false],
    [{ kind: "low" }, true],
    [{ form: { name: "partition", seat: false } }, false],
    [{ form: { name: "parapet", seat: true } }, true],
  ] as const) {
    const params = { ...size, ...choice };
    const model = prepareArchetype(AutoMovieArchetypeWall.create(params, 4));
    const fixture = openPartFixture({ wall: AutoMovieArchetypeWall.part(params) });
    try {
      const sites = model.model.affordances.map(({ id }) => id);
      assert.equal(sites.includes("seat"), seated);
      assert.equal(fixture.sites("wall").includes("seat"), seated);
      assert.equal(model.affordance("top").length, size.length);
      for (const site of ["top", "seat"] as const) {
        if (site === "seat" && !seated) continue;
        const { x, y, z } = model.site(site);
        assert.deepEqual([x, y, z], [0, 0.55, 0.2]);
        assert.deepEqual(fixture.port("wall", site).at, [x, y, z]);
      }
    } finally {
      fixture.close();
    }
  }
});

const masonry = {
  length: 1, height: 0.5, thickness: 0.2, mass: 80, fractureEnergy: 71,
  breach: {
    centre: 0.375, bottom: 0, width: 0.125, height: 0.25,
    block: { length: 0.25, height: 0.25 },
  },
} as const;

test("selects only the block inside each breach and reports a miss", () => {
  const hit = (centre: number) => AutoMovieGeometryModel.assemblePart({
    id: "wall",
    root: AutoMovieArchetypePart.use(AutoMovieArchetypeWall.part({
      ...masonry, breach: { ...masonry.breach, centre },
    })),
  });
  for (const centre of [-0.375, 0.375]) {
    const { model } = requireArchetypeFixture(hit(centre));
    assert.equal(model.contact?.fracture, 71);
    assert.equal(model.fractures.length, 1);
    const [block] = model.fractures;
    assert.equal(block!.parts.length, 1);
    const loose = model.parts.find(({ id }) => id === block!.parts[0]);
    assert.ok(loose);
    const { min, max } = AutoMovieGeometryModel.restExtent([loose]);
    assert.equal(min.x, centre - 0.125);
    assert.equal(max.x, centre + 0.125);
    assert.equal(min.y, 0);
    assert.equal(max.y, 0.25);
    const finished = prepareArchetype(AutoMovieArchetypeWall.create({
      ...masonry, kind: "full", breach: { ...masonry.breach, centre },
    }));
    assert.equal(finished.model.fractures.length, 1);
    const released = finished.model.fractures[0]!.parts;
    assert.equal(released.length, 1);
    const blockPart = finished.model.parts.find(({ id }) => id === released[0]);
    assert.ok(blockPart);
    assert.deepEqual(AutoMovieGeometryModel.restExtent([blockPart]), { min, max });
    assert.equal(finished.model.contact?.fracture, 71);
  }
  const miss = hit(3);
  assert.equal(miss.success, false);
  assert.ok(miss.errors.some((error) => error.reason.includes("No copy has its middle")));
});

test("binds the courses and the sites to the same length and height", () => {
  const part = AutoMovieArchetypeWall.part({
    ...masonry, length: { dimension: "span" }, height: { dimension: "rise" },
  });
  const fixture = openPartFixture({
    wall: AutoMovieArchetypePart.use(part, {
      draw: { family: "masonry", units: { span: "m", rise: "m" }, fixed: { span: 1.5, rise: 0.75 } },
    }),
  });
  try {
    const { min, max } = fixture.extent("wall");
    assert.equal(min.x, -0.75);
    assert.equal(max.x, 0.75);
    assert.equal(min.y, 0);
    assert.equal(max.y, 0.75);
    assert.equal(fixture.port("wall", "top").at[1], max.y);
    assert.ok(Math.abs(fixture.weigh("wall").mass - 80) < 1e-9);
  } finally {
    fixture.close();
  }
});

test("releases a single block at the calibrated energy in either detail", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const detail of ["low", "high"] as const) {
      const declaration = AutoMovieArchetypePart.model(detail, AutoMovieArchetypePart.use(AutoMovieArchetypeWall.part(masonry), { detail }));
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["broken"], sites: [] }),
      );
      const impact = (energy: number) => requireArchetypeFixture(reader.read({
        type: "broken", state: {}, hit: { energy, momentum: { x: 0, y: 0, z: -1 } },
      })).split;
      assert.equal(impact(70), null);
      const split = impact(71);
      assert.ok(split && split.remainder);
      assert.equal(split.fragments.length, 1);
      assert.equal(split.fragments[0]!.model.parts.length, 1);
      assert.equal(split.fragments[0]!.model.parts.length + split.remainder.parts.length,
        publication.model.parts.length);
    }
  } finally {
    compiler.close();
  }
});

test("reports absent calibration rather than assuming a fracture energy", () => {
  const part = AutoMovieArchetypeWall.part({ breach: masonry.breach, length: 1, height: 0.5 });
  // The compiler resolves limits before geometry assembles the bound tree.
  const compiler = new AutoMovieCompiler();
  try {
    const result = compiler.model.compile(AutoMovieArchetypePart.model("wall", AutoMovieArchetypePart.use(part)));
    assert.equal(result.success, false);
    assert.ok(result.errors.some((finding) => finding.segments.includes("fractureEnergy")));
  } finally {
    compiler.close();
  }
});

test("high detail preserves the loose blocks of a breached wall and chips each by itself", () => {
  const part = AutoMovieArchetypeWall.part(BREACHING);
  assertPartDetail(part, { ports: ["face", "top"], label: "wall-breached" });
  const fixture = openPartFixture({
    low: { part, detail: "low" },
    high: { part, detail: "high" },
  });
  try {
    const low = requireArchetypeFixture(fixture.compiler.parts.appearance("low")).parts;
    const high = requireArchetypeFixture(fixture.compiler.parts.appearance("high")).parts;
    assert.ok(high.length >= 10, `expected coursed masonry blocks, got ${high.length}`);
    assert.equal(high.length, low.length);
    for (const [i, { id, geometry }] of high.entries())
      assert.notDeepEqual(geometry, low[i]!.geometry, id);
  } finally {
    fixture.close();
  }
});

/** A production can give the lintel an arched soffit and the piers turned shafts. */
for (const [span, rise, seed] of [[1.6, 0.6, 13], [2.8, 1.2, 23]] as const)
  test(`high detail sketches an arch on two columns across ${span} metres`, () => {
    const radius = 0.15;
    const spring = 2;
    const columns = ["west", "east"];
    const stone = { color: "#c9b699", roughness: 0.8 };
    const low: IAutoMovieModelDeclaration<"crown", never> = {
      type: "model", id: "arcade", name: "arched opening",
      draw: { family: "arcade", seed, units: {}, fixed: {} },
      parts: [
        ...columns.map((id) => ({
          id, ...stone, shape: { type: "cylinder" as const, radius, height: spring },
        })),
        { id: "lintel", ...stone, shape: { type: "box", width: span + 4 * radius, height: rise, depth: 2 * radius } },
      ],
      connections: [
        ...columns.map((part, i) => ({
          parent: { part: null, offset: { x: (2 * i - 1) * (span / 2 + radius) } },
          child: { part, align: { y: "min" as const } },
        })),
        { parent: { part: null, offset: { y: spring } }, child: { part: "lintel", align: { y: "min" } } },
      ],
      sites: [{ id: "crown", at: { part: "lintel", align: { y: "max" } } }],
      physics: { mass: 900, material: "concrete" },
    };
    const half = span / 2;
    const end = half + 2 * radius;
    const bottom = -rise / 2;
    const arch = (at: number) => AutoMovieArchetypeSketch.section(at, [
      { point: [-end, bottom], corner: true },
      { point: [-half, bottom], corner: true },
      { point: [-0.75 * half, 0] },
      { point: [0, 0.25 * rise] },
      { point: [0.75 * half, 0] },
      { point: [half, bottom], corner: true },
      { point: [end, bottom], corner: true },
      { point: [end, -bottom], corner: true },
      { point: [-end, -bottom], corner: true },
    ]);
    const lintel = AutoMovieArchetypeSketch.loft([arch(-radius), arch(radius)], {
      type: "straight", origin: { x: 0, y: 0, z: 0 },
      u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 },
    });
    const ring = (y: number, r: number) => AutoMovieArchetypeSketch.section(y, [
      { point: [r, 0] }, { point: [0, r] }, { point: [-r, 0] }, { point: [0, -r] },
    ]);
    const shaft = AutoMovieArchetypeSketch.loft([
      ring(-spring / 2, radius), ring(0, 0.11), ring(spring / 2, radius),
    ]);
    const high = AutoMovieArchetypeDetail.apply(low, {
      detail: "high",
      drawings: [
        { part: "lintel", form: lintel },
        ...columns.map((part) => ({ part, form: shaft })),
      ],
    });
    assertArchetypeDetail(low, high);
    const { model, site } = prepareArchetype(high);
    assert.ok(Math.abs(site("crown").y - spring - rise) <= 1e-12);
    for (const part of model.parts) {
      assert.ok(part.geometry.type === "mesh");
      const p = part.geometry.mesh.positions;
      let lower = Infinity;
      let upper = -Infinity;
      let soffit = Infinity;
      let waist = 0;
      for (let i = 1; i < p.length; i += 3) {
        const height = p[i]! + part.transform!.translation.y;
        lower = Math.min(lower, height);
        upper = Math.max(upper, height);
        if (Math.abs(p[i - 1]!) < half / 8) soffit = Math.min(soffit, height);
        if (Math.abs(p[i]!) <= 1e-12) waist = Math.max(waist, p[i - 1]!);
      }
      assert.ok(Math.abs((part.id === "lintel" ? lower : upper) - spring) <= 1e-12);
      if (part.id === "lintel") assert.ok(soffit > spring + rise / 2 && soffit < site("crown").y);
      else assert.ok(waist > 0 && waist < radius);
    }
  });
