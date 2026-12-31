import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { portSites } from "../../../internal/test/parts/portSites";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLipstick } from "./AutoMovieArchetypeLipstick";

// The case of 21 by 74 mm lets 15 mm of the bullet out.
test("lays the reference lipstick down at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeLipstick.part(), {
    kg: 0.02,
    size: [0.021, 0.021, 0.089],
    tolerance: 2e-4,
  }));

test("lays a capped lipstick down and draws its cap off", () =>
  assertObjectPart(AutoMovieArchetypeLipstick.part({ capLength: 0.03, kg: 0.025 }), {
    kg: 0.025,
    size: [0.021, 0.021, 0.104],
    tolerance: 2e-4,
  }));

test("keeps the lipstick tip round below the slanted face at two diameters", () => {
  for (const tipDiameter of [0.01, 0.014]) {
    const part = AutoMovieArchetypeLipstick.part({ tipDiameter, exposure: 0.018 });
    const fixture = openPartFixture({ stick: { part, detail: "high" } });
    try {
      const model = { type: "reference", target: "part-model", id: "stick" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "scene" }));
      const wax = scene.parts.find(({ id }) => id.includes("bullet"));
      assert.ok(wax && wax.geometry.type === "mesh");
      const p = wax.geometry.mesh.positions;
      const radius = tipDiameter / 2;
      let high = -Infinity;
      let low = -Infinity;
      let halfWidth = 0;
      for (let i = 0; i < p.length; i += 3) {
        const [x, y, z] = [p[i]!, p[i + 1]!, p[i + 2]!];
        halfWidth = Math.max(halfWidth, Math.abs(x));
        if (z < -0.999 * radius) high = Math.max(high, y);
        if (z > 0.999 * radius) low = Math.max(low, y);
      }
      assertTriple([high, low, halfWidth], [0.018, 0.018 - 0.75 * tipDiameter, radius], "wax", 1e-4);
    } finally {
      fixture.close();
    }
  }
});

test("keeps the lipstick clear of the cap wall and end throughout both strokes", () => {
  const colors = { works: "#6a5744", case: "#183950", bullet: "#ad2145" };
  const stick = AutoMovieArchetypeLipstick.part({
    caseLength: 0.08, baseLength: 0.02, width: 0.024, tipDiameter: 0.012,
    exposure: 0.018, capLength: 0.03, turn: 270, wall: 0.25, colors,
  });
  const fixture = openPartFixture({ stick: { part: portSites(stick), detail: "high" } });
  try {
    const model = { type: "reference", target: "part-model", id: "stick" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "scene" }));
    for (const color of Object.values(colors))
      assert.ok(scene.materials.some(({ baseColor }) => baseColor.hex === color), color);
    for (const name of ["case", "cap"]) {
      const wall = scene.parts.find(({ id }) => id === name || id.startsWith(name + ":"));
      assert.ok(wall && wall.geometry.type === "mesh", name);
      const p = wall.geometry.mesh.positions;
      let bore = Infinity;
      for (let i = 0; i < p.length; i += 3)
        bore = Math.min(bore, Math.hypot(p[i]!, p[i + 2]!));
      // A quarter of the 6 mm gap is wall. The wax has 4.5 mm of radial clearance.
      assert.ok(Math.abs(bore - 0.0105) < 1e-6, name + " bore " + bore);
    }
    const at = (site: string, twist: number, cap: number) =>
      fixture.port("stick", "site:" + site, { twist, cap }).at;
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(model, {
      tables: ["mesh"], sites: [],
    }));
    const positions = (name: string, twist: number, cap: number) => {
      const part = scene.parts.find(({ id }) => id === name || id.startsWith(name + ":"));
      assert.ok(part, name);
      return requireArchetypeFixture(reader.read({
        type: "mesh", part: part.id, state: { twist: [twist], cap: [cap] },
      })).mesh.positions;
    };
    assertTriple(at("twistGrip", 0, 0), [0, 0.012, 0.01], "twist ring");
    for (const twist of [0, 135, 270])
      for (const cap of [0, 0.015, 0.03]) {
        const tip = at("face", twist, cap);
        const grip = at("capGrip", twist, cap);
        assertTriple(tip, [0, 0.012, 0.098 - 0.018 * twist / 270], "wax tip");
        assertTriple(grip, [0, 0.012, 0.092 + cap], "middle of the 24 mm hollow");
        const wax = positions("bullet", twist, cap);
        let high = -Infinity;
        let low = -Infinity;
        let radius = 0;
        for (let i = 0; i < wax.length; i += 3) {
          const y = wax[i + 1]! - 0.012;
          radius = Math.max(radius, Math.hypot(wax[i]!, y));
          if (y > 0.00599) high = Math.max(high, wax[i + 2]!);
          if (y < -0.00599) low = Math.max(low, wax[i + 2]!);
        }
        assertTriple([high, low, radius], [tip[2], tip[2] - 0.009, 0.006], "moving cut", 1e-4);
        const end = positions("capEnd", twist, cap);
        let inside = Infinity;
        for (let i = 2; i < end.length; i += 3) inside = Math.min(inside, end[i]!);
        assert.ok(Math.abs(inside - 0.104 - cap) < 1e-6, "inside of cap end");
        assert.ok(inside - high >= 0.006 - 1e-6, "room under the cap end");
      }
  } finally {
    fixture.close();
  }
});

test("turns the bullet of a lipstick into its case", () =>
  readObjects({ stick: AutoMovieArchetypeLipstick.part({ capLength: 0.03 }) }, ({ site }) => {
    const face = (values = {}) => site("stick", "face", values).at;
    assertTriple(face(), [0, 0.0105, 0.089], "bullet out");
    assertTriple(face({ twist: 180 }), [0, 0.0105, 0.0815], "half a turn");
    assertTriple(face({ twist: 360 }), [0, 0.0105, 0.074], "bullet in");
    assertTriple(face({ cap: 0.03 }), [0, 0.0105, 0.089], "the cap leaves it");
    // The cap is hollow for 22.5 mm of its 30 mm.
    assertTriple(site("stick", "capGrip").at, [0, 0.0105, 0.08525], "cap on");
    assertTriple(site("stick", "capGrip", { cap: 0.03 }).at, [0, 0.0105, 0.11525], "cap off");
    assertTriple(site("stick", "grip", { twist: 360 }).at, [0, 0.0105, 0.04995], "case");
  }));

test("draws the sizes of a lipstick", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeLipstick.part(drawn), {
    caseLength: { band: trialBand(0.06, 0.09), read: ({ site }) => site("face")[2] - 0.015 },
    width: { band: trialBand(0.018, 0.025), read: ({ site }) => 2 * site("face")[1] },
    capLength: {
      band: trialBand(0.02, 0.05),
      read: ({ extent, site }) => extent.max.z - site("face")[2] + 0.015,
    },
  }));

test("weighs a lipstick of the reference size by its plastic and wax", () =>
  readObjects({ same: AutoMovieArchetypeLipstick.part({ tipDiameter: 0.0126 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.02) <= 0.0006, `${mass} kg`);
  }));
