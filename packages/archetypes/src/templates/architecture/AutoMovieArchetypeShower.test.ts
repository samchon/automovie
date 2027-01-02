import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeShower } from "./AutoMovieArchetypeShower";

test("puts the valve and the head of a shower across from its seat", (): void =>
  readPart(AutoMovieArchetypeShower.part(), (shower) => {
    shower.spans([-0.5075, 0, 0], [0.5075, 2, 0.965]);
    assert.ok(Math.abs(shower.weigh().mass - 85) <= 1e-9);
    shower.stands("top", [0, 0.013, 0.5075], [0, 1, 0]);
    shower.stands("threshold", [0, 0.013, 0.965], [0, 1, 0]);
    shower.stands("entry", [0, 0.013, 0.965], [0, 1, 0]);
    shower.stands("seat", [0.065, 0.4705, 0.47], [0, 1, 0]);
    shower.stands("controlFace", [-0.4175, 1.1055, 0.47], [1, 0, 0]);
    shower.stands("spray", [-0.3075, 1.913, 0.47], [0, -1, 0]);
    assertTriple(
      shower.port("controlFace", { control: 150 }).along,
      [0, -0.5, -Math.sqrt(0.75)],
      "valve at 150 degrees",
    );
    shower.shifts("controlFace", { control: 150 }, [0, 0, 0]);
    shower.refuses({ control: 150.1 }, { control: -0.1 });
    shower.omits("pouring");
  }));

test("keeps the seat and the valve of a shower within the ranges of the standard", (): void => {
  for (const [seat, seatDepth, control] of [
    [0.43, 0.38, 0.965],
    [0.485, 0.405, 1.22],
  ] as const)
    readPart(AutoMovieArchetypeShower.part({ seat, seatDepth, control }), (shower) => {
      shower.stands("seat", [0.4575 - seatDepth, 0.013 + seat, 0.47]);
      shower.stands("controlFace", [-0.4175, 0.013 + control, 0.47]);
    });
});

test("lets water run from every hole of a shower head on the declared ring", (): void => {
  const part = AutoMovieArchetypeShower.part({
    stream: { flow: 1.5e-4, speed: 3, falls: 1.9 },
    build: { threads: 5, ring: 0.7 },
    headRadius: 0.05,
  });
  readPart(part, (shower) => shower.shifts("spray", { pouring: 1 }, [0, 0, 0]));
  const fixture = openPartFixture({ shower: part });
  try {
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "shower" },
        { type: "scene" },
      ),
    );
    const streams = (scene.outputs ?? []).filter((o) => o.to.type === "stream");
    assert.equal(streams.length, 5);
    const byId = new Map(scene.parts.map((p) => [p.id, p]));
    const spray = fixture.port("shower", "spray").at;
    for (const out of streams) {
      assert.ok(Math.abs(out.factor - 1.5e-4 / 5) <= 1e-12);
      assert.equal(out.to.type, "stream");
      const partObj = byId.get(out.to.part);
      assert.ok(partObj?.transform);
      const t = partObj.transform.translation;
      const dx = t.x - spray[0];
      const dz = t.z - spray[2];
      const r = Math.sqrt(dx * dx + dz * dz);
      assert.ok(Math.abs(r - 0.7 * 0.05) <= 1e-6, `outlet radius ${r}`);
      assert.ok(Math.abs(t.y - spray[1]) <= 1e-6, `outlet height ${t.y}`);
    }
  } finally {
    fixture.close();
  }
});

test("honours custom shower sizes, mass and drawing overrides", (): void => {
  const custom = AutoMovieArchetypeShower.part({
    source: "specimen",
    seat: 0.46,
    seatDepth: 0.4,
    control: 1.05,
    interior: 1.0,
    wall: 0.06,
    threshold: 0.02,
    wallHeight: 2.1,
    sprayReach: 0.2,
    sprayHeight: 1.95,
    valveTurn: 120,
    mass: 95,
    drawings: {
      "body-tray": { type: "bevel", width: 1.12, height: 0.02, depth: 1.06, inset: 0.003 },
    },
  });
  readPart(custom, (shower) => {
    shower.spans([-0.56, 0, 0], [0.56, 2.1, 1.06]);
    assert.ok(Math.abs(shower.weigh().mass - 95) <= 1e-9);
    shower.stands("spray", [-0.3, 1.97, 0.5225], [0, -1, 0]);
    shower.refuses({ control: 120.1 });
  });
  assertPartDetail(custom, { ports: ["spray", "controlFace"], label: "shower-custom" });
});

test("refuses a shower with no room left for its seat", (): void =>
  refusePart(AutoMovieArchetypeShower.part({ seatGap: 1 }), /positive/));

test("enforces ADA threshold/seatGap limits only in published mode and allows specimen overrides", (): void => {
  const specimen = AutoMovieArchetypeShower.part({
    source: "specimen",
    interior: 1.2,
    seat: 0.46,
    seatDepth: 0.4,
    control: 1.05,
    threshold: 0.03,
    seatGap: 0.3,
  });
  assert.equal(specimen.draw?.choices?.source.value, "specimen");
  assert.equal(specimen.draw?.fixed?.threshold, 0.03);
  refusePart(AutoMovieArchetypeShower.part({ threshold: 0.02 }), /608\.7/);
  refusePart(AutoMovieArchetypeShower.part({ seatGap: 0.1 }), /610\.3/);
  refusePart(AutoMovieArchetypeShower.part({ valveProjection: 0.6 }), /seat and its valve/);
});

test("Shower admits the published threshold boundary", () => {
  readPart(AutoMovieArchetypeShower.part({ threshold: 0.013 }), (shower) =>
    shower.stands("threshold", [0, 0.013, 0.965], [0, 1, 0]));
});

test("Shower refuses the custom threshold in published mode", () => {
  refusePart(AutoMovieArchetypeShower.part({ source: "published", threshold: 0.02 }), /608\.7/);
});
