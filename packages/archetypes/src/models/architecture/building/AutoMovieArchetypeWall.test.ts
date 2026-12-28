import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { BREACHING } from "../../../executable/cases/internal/BREACHING";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDetail as Detail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../core/AutoMovieArchetypeSketch";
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
    const arch = (at: number) => Sketch.section(at, [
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
    const lintel = Sketch.loft([arch(-radius), arch(radius)], {
      type: "straight", origin: { x: 0, y: 0, z: 0 },
      u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 },
    });
    const ring = (y: number, r: number) => Sketch.section(y, [
      { point: [r, 0] }, { point: [0, r] }, { point: [-r, 0] }, { point: [0, -r] },
    ]);
    const shaft = Sketch.loft([
      ring(-spring / 2, radius), ring(0, 0.11), ring(spring / 2, radius),
    ]);
    const high = Detail.apply(low, {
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
