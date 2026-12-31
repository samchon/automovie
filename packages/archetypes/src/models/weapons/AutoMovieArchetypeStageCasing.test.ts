import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeStageCasing } from "./AutoMovieArchetypeStageCasing";

test("sets the grip between the lip and shoulder on each drawn casing", () => {
  for (const length of [0.07, 0.08]) {
    const { site, affordance, reader } = prepareArchetype(AutoMovieArchetypeStageCasing.create({
      model: "specimen", length, diameter: 0.016, base: 0.014, neck: 0.01, lip: 0.0015,
      neckLength: 0.011, shoulderLength: 0.006, wall: 0.0005, head: 0.006, mass: 0.015,
    }));
    const shoulder = length - 0.017;
    assertNear(site("mouth").y, length, "mouth height");
    assertNear(site("grip").y, (shoulder + 0.0015) / 2, "grip centre");
    assertNear(affordance("grip").length!, shoulder - 0.0015, "grip length");
    assertNear(affordance("grip").aperture!, 0.014, "base diameter");
    assertNear(archetypeExtent(reader, "y", ["head"]).high, 0.006, "solid end");
    assertNear(archetypeExtent(reader, "x", ["rim"]).size, 0.016, "rim diameter");
  }
});

function piecePoints(parts: readonly IAutoMovieModelPart[], piece: string): IAutoMovieVector3[] {
  const matched = parts.filter(
    ({ id, name }) =>
      name === piece || id === piece || id === `${piece}:${piece}` || id.startsWith(`["${piece}:${piece}",`),
  );
  assert.ok(matched.length > 0, piece);
  const out: IAutoMovieVector3[] = [];
  for (const part of matched) {
    assert.ok(part.geometry.type === "mesh", part.id);
    const p = part.geometry.mesh.positions;
    for (let i = 0; i < p.length; i += 3) {
      const local = { x: p[i]!, y: p[i + 1]!, z: p[i + 2]! };
      if (part.transform) {
        const rot = AutoMovieGeometryQuaternion.rotateVector(part.transform.rotation, local);
        out.push({
          x: rot.x + part.transform.translation.x,
          y: rot.y + part.transform.translation.y,
          z: rot.z + part.transform.translation.z,
        });
      } else {
        out.push(local);
      }
    }
  }
  return out;
}

for (const [label, params, length, diameter, neck] of [
  ["springfield", { lip: 0.0012 }, 0.0633, 0.01204, 0.00865],
  [
    "specimen",
    { length: 0.08, diameter: 0.016, base: 0.014, neck: 0.01, lip: 0.0015 },
    0.08,
    0.016,
    0.01,
  ],
] as const)
  test(`the empty ${label} casing has a recessed foot and an open mouth`, () => {
    const casing = AutoMovieArchetypeStageCasing.part(params);
    assertPartDualDetail({ casing });
    const radius = diameter / 2;
    readObjects({ casing }, ({ site }) => {
      assertNear(site("casing", "mouth").at[1], length, "mouth");
      assertNear(site("casing", "grip").at[1], (params.lip + length - 0.014) / 2, "grip centre");
    });
    const fixture = openPartFixture({ high: AutoMovieArchetypePart.use(casing, { detail: "high" }) });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "high" },
          { type: "scene" },
        ),
      );
      const rim = piecePoints(scene.parts, "rim");
      const foot = rim
        .filter((p) => Math.abs(p.y) < 1e-9)
        .map((p) => Math.sqrt(p.x * p.x + p.z * p.z));
      assertNear(Math.min(...foot), 0.47 * radius, "inner edge of foot");
      assertNear(Math.max(...foot), 0.9 * radius, "outer edge of foot");
      assertNear(Math.max(...rim.map((p) => Math.sqrt(p.x * p.x + p.z * p.z))), radius, "rim");
      assertNear(Math.max(...rim.map((p) => p.y)), params.lip, "head seam");
      const body = piecePoints(scene.parts, "body");
      const mouth = body
        .filter((p) => Math.abs(p.y - length) < 1e-9)
        .map((p) => Math.sqrt(p.x * p.x + p.z * p.z));
      assertNear(Math.min(...mouth), neck / 2 - 0.0004, "open bore");
      assertNear(Math.max(...mouth), neck / 2, "neck");
    } finally {
      fixture.close();
    }
  });
