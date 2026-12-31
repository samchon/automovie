import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeWall } from "./AutoMovieArchetypeWall";

for (const kind of ["low", "full"] as const) {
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
      for (let i = 0; i < p.length; i += 3) {
        if (Math.abs(p[i + 1]! + (wall.transform?.translation.y ?? 0) - ledge) <= 1e-6) {
          front = Math.max(front, p[i + 2]!);
        }
      }
      assert.ok(Math.abs(front - params.thickness / 2) <= 1e-6);
    } finally {
      fixture.close();
    }
  });
}

test("keeps the ledge but offers a seat only on the chosen wall forms", () => {
  const size = { length: 2.4, height: 0.55, thickness: 0.4, mass: 520 };
  for (const [choice, seated] of [
    [{ kind: "full" }, false],
    [{ kind: "low" }, true],
    [{ form: { name: "partition", seat: false } }, false],
    [{ form: { name: "parapet", seat: true } }, true],
  ] as const) {
    const params = { ...size, ...choice };
    const fixture = openPartFixture({ wall: AutoMovieArchetypeWall.part(params) });
    try {
      assert.equal(fixture.sites("wall").includes("seat"), seated);
      for (const site of ["top", "seat"] as const) {
        if (site === "seat" && !seated) continue;
        assert.deepEqual(fixture.port("wall", site).at, [0, 0.55, 0.2]);
      }
    } finally {
      fixture.close();
    }
  }
});

const masonry = {
  length: 1,
  height: 0.5,
  thickness: 0.2,
  mass: 80,
  fractureEnergy: 71,
  breach: {
    centre: 0.375,
    bottom: 0,
    width: 0.125,
    height: 0.25,
    block: { length: 0.25, height: 0.25 },
  },
} as const;

test("selects only the block inside each breach and reports a miss", () => {
  const hit = (centre: number) =>
    AutoMovieGeometryModel.assemblePart({
      id: "wall",
      root: AutoMovieArchetypePart.use(
        AutoMovieArchetypeWall.part({
          ...masonry,
          breach: { ...masonry.breach, centre },
        }),
      ),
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
  }
  const miss = hit(3);
  assert.equal(miss.success, false);
  assert.ok(miss.errors.some((error) => error.reason.includes("No copy has its middle")));
});

test("binds the courses and the sites to the same length and height", () => {
  const part = AutoMovieArchetypeWall.part({
    ...masonry,
    length: { dimension: "span" },
    height: { dimension: "rise" },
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
      const declaration = AutoMovieArchetypePart.model(
        detail,
        AutoMovieArchetypePart.use(AutoMovieArchetypeWall.part(masonry), { detail }),
      );
      const publication = requireArchetypeFixture(compiler.model.compile(declaration));
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["broken"], sites: [] }),
      );
      const impact = (energy: number) =>
        requireArchetypeFixture(
          reader.read({
            type: "broken",
            state: {},
            hit: { energy, momentum: { x: 0, y: 0, z: -1 } },
          }),
        ).split;
      assert.equal(impact(70), null);
      const split = impact(71);
      assert.ok(split && split.remainder);
      assert.equal(split.fragments.length, 1);
      assert.equal(split.fragments[0]!.model.parts.length, 1);
      assert.equal(
        split.fragments[0]!.model.parts.length + split.remainder.parts.length,
        publication.model.parts.length,
      );
    }
  } finally {
    compiler.close();
  }
});

test("reports absent calibration rather than assuming a fracture energy", () => {
  const part = AutoMovieArchetypeWall.part({ breach: masonry.breach, length: 1, height: 0.5 });
  const compiler = new AutoMovieCompiler();
  try {
    const result = compiler.model.compile(
      AutoMovieArchetypePart.model("wall", AutoMovieArchetypePart.use(part)),
    );
    assert.equal(result.success, false);
    assert.ok(result.errors.some((finding) => finding.segments.includes("fractureEnergy")));
  } finally {
    compiler.close();
  }
});

test("high detail preserves the loose blocks of a breached wall and chips each by itself", () => {
  const part = AutoMovieArchetypeWall.part({
    length: 1.6,
    height: 1.0,
    thickness: 0.2,
    mass: 400,
    breach: { centre: 0, bottom: 0.2, width: 0.6, height: 0.4 },
    fractureEnergy: 1200,
  });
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
    for (const [i, { id, geometry }] of high.entries()) {
      assert.notDeepEqual(geometry, low[i]!.geometry, id);
    }
  } finally {
    fixture.close();
  }
});
