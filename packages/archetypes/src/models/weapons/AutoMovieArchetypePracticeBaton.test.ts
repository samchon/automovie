import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";

for (const [model, length, hold, diameter] of [
  ["mp24", 0.6096, 0.1, 0.03],
  ["mp26", 0.6604, 0.14, 0.034],
] as const)
  test(`the ${model} practice baton has twelve raised rings within the saved hand span`, () => {
    const baton = AutoMovieArchetypePracticeBaton.part({
      model,
      hold,
      diameter,
      sweet: 0.08,
      kg: 0.45,
    });
    assertPartDualDetail({ baton });
    const radius = diameter / 2;
    readObjects({ baton }, ({ site }) => {
      assertNear(site("baton", "grip").at[1], hold, "hand centre");
      assertNear(site("baton", "face").at[1], length - 0.08, "face");
      assertNear(site("baton", "face").at[2], radius, "shaft");
    });
    const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(baton, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const shaft = scene.parts.find(
        ({ id, name }) =>
          name === "shaft" || id === "shaft" || id === "shaft:shaft" || id.startsWith('["shaft:shaft",'),
      );
      assert.ok(shaft !== undefined && shaft.geometry.type === "mesh");
      const raw = shaft.geometry.mesh.positions;
      const points: { x: number; y: number; z: number }[] = [];
      for (let i = 0; i < raw.length; i += 3) {
        const local = { x: raw[i]!, y: raw[i + 1]!, z: raw[i + 2]! };
        if (shaft.transform) {
          const rot = AutoMovieGeometryQuaternion.rotateVector(shaft.transform.rotation, local);
          points.push({
            x: rot.x + shaft.transform.translation.x,
            y: rot.y + shaft.transform.translation.y,
            z: rot.z + shaft.transform.translation.z,
          });
        } else {
          points.push(local);
        }
      }
      assertNear(Math.min(...points.map((p) => p.y)), 0, "butt");
      assertNear(Math.max(...points.map((p) => p.y)), length, "tip");
      const bands = new Map<number, number>();
      for (const { x, y, z } of points) {
        const r = Math.sqrt(x * x + z * z);
        assert.ok(r <= radius + 1e-9);
        if (y > 0.2 * hold + 1e-9 && y < 1.8 * hold - 1e-9)
          bands.set(y, Math.max(bands.get(y) ?? 0, r));
      }
      const rings = [...bands].sort(([a], [b]) => a - b);
      assert.equal(rings.length, 48);
      for (let i = 0; i < 12; ++i) {
        const pitch = (1.6 * hold) / 12;
        const start = 0.2 * hold + i * pitch;
        for (const [index, [y, r]] of rings.slice(4 * i, 4 * i + 4).entries()) {
          assert.ok(y > start && y < start + pitch);
          assertNear(r, radius * (index < 2 ? 0.88 : 0.97), `ring ${i}`);
        }
      }
    } finally {
      fixture.close();
    }
  });
