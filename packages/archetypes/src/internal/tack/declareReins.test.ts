import type { IAutoMovieMesh, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeEquid as Equid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const { horse, equipment: { saddle } } = EQUID_INPUTS;
for (const detail of ["low", "high"] as const)
  test.each([saddle.reins.width, 0.004, 0.0008])(`the ${detail} reins pass outside the neck between the grip and bit at %s m`, (width) => {
    const failures: string[] = [];
    let readings = 0;
    for (const [radius, fittings, length] of [
      [0.08, {}, undefined],
      [0.09, { ring: 0.055, rise: 0.2, apart: 0.11, short: 0.13 }, undefined],
      [0.07, { ring: 0.045, rise: 0.13, apart: 0.06, short: 0.07 }, 1.06],
      [0.08, {}, 1.2],
    ] as const) {
      const reins = { ...saddle.reins, width, length };
      const body = { ...horse.body, neck: { ...horse.body.neck, radius } };
      const tack = { ...saddle, reins, fittings: { reins: fittings } };
      const eq = prepareArchetype(Equid.equid("equid", { ...horse, body, tack, detail }, 17), {
        tables: ["pose", "span", "mesh"],
      });
      const measure = measureArchetypeJoin(eq.publication);
      for (const angle of [-30, 0, 15]) {
        const state = { head: [angle, 0, 0] };
        const [placed, left, right, leftMesh, rightMesh] = eq.reader.batch([
          { type: "pose", state },
          { type: "span", line: "rein-left", state },
          { type: "span", line: "rein-right", state },
          { type: "mesh", part: "rein-left", state },
          { type: "mesh", part: "rein-right", state },
        ]);
        const pose = requireArchetypeFixture(placed);
        const neck = pose.parts.find(({ id }) => id === "neck")!.transform;
        assert.ok(neck);
        const site = (name: string) => pose.affordances.find(({ id }) => id === name)!.frame.translation;
        for (const side of ["left", "right"] as const) {
          const line = `rein-${side}`;
          const { span } = requireArchetypeFixture(side === "left" ? left : right);
          const { mesh } = requireArchetypeFixture(side === "left" ? leftMesh : rightMesh);
          const grip = site(`${side}Rein`);
          const bit = site(`${side}Bit`);
          const label = `${side} at ${angle}, radius ${radius}, length ${length}`;
          for (const axis of ["x", "y", "z"] as const)
            assert.ok(Math.abs(span.to[axis] - bit[axis]) < 1e-10, label);
          const x = span.from.x - grip.x;
          const y = span.from.y - grip.y;
          const z = span.from.z - grip.z;
          assert.ok(Math.abs(Math.sqrt(x * x + y * y + z * z) - reins.grip / 2) < 1e-10, label);
          assert.equal(span.slack, length !== undefined && span.length < length, label);
          const join = measure(pose, "neck", line);
          const clearance = radialDistance(mesh, neck) - radius * horse.withersHeight;
          if (join.relation !== "apart" || !(clearance >= 0))
            failures.push(`${label}, slack ${span.slack}: ${join.relation}, clearance ${clearance} m`);
          ++readings;
        }
      }
    }
    assert.equal(readings, 24);
    assert.deepEqual(failures, []);
  });

test("a neck axis passing through a face has zero clearance even when all its edges miss", () => {
  const neck: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  // Each side is farther than half a metre from the axis.
  const face: IAutoMovieMesh = {
    positions: [2, 0, 0, -2, 0, 2, -2, 0, -2],
    indices: null, normals: null, uvs: null, skin: null,
  };
  for (const indices of [null, [0, 2, 1]]) {
    assert.equal(radialDistance({ ...face, indices }, neck), 0);
    const outside = { ...neck, translation: { x: 3, y: 0, z: 0 } };
    assert.equal(radialDistance({ ...face, indices }, outside), 1);
  }
  // A vertical face can project to a single line away from the axis.
  assert.equal(radialDistance({ ...face, positions: [1, 0, 0, 2, 0, 0, 2, 1, 0] }, neck), 1);
});

/** Distance from the neck axis to the closest point of any drawn triangle. */
function radialDistance(mesh: IAutoMovieMesh, neck: IAutoMovieTransform): number {
  const { translation, rotation: q } = neck;
  // This fixture pitches its neck about X. Project into its local XZ plane.
  assert.ok(q.y === 0 && q.z === 0);
  const p = mesh.positions;
  const points = Array.from({ length: p.length / 3 }, (_, i) => ({
    x: p[3 * i]! - translation.x,
    z: (p[3 * i + 2]! - translation.z) * (1 - 2 * q.x * q.x)
      - (p[3 * i + 1]! - translation.y) * (2 * q.x * q.w),
  }));
  const indices = mesh.indices ?? points.map((_, i) => i);
  assert.ok(indices.length > 0);
  let least = Infinity;
  for (let i = 0; i < indices.length; ++i) {
    const a = points[indices[i]!]!;
    const b = points[indices[i % 3 === 2 ? i - 2 : i + 1]!]!;
    if (i % 3 === 0) {
      // Either winding can enclose the projected axis. Edges also cover degenerate projections.
      const c = points[indices[i + 2]!]!;
      const ab = a.x * b.z - a.z * b.x;
      const bc = b.x * c.z - b.z * c.x;
      const ca = c.x * a.z - c.z * a.x;
      if ((ab > 0 && bc > 0 && ca > 0) || (ab < 0 && bc < 0 && ca < 0)) return 0;
    }
    const x = b.x - a.x;
    const z = b.z - a.z;
    const squared = x * x + z * z;
    const t = squared === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * x + a.z * z) / squared));
    const u = a.x + t * x;
    const v = a.z + t * z;
    least = Math.min(least, u * u + v * v);
  }
  return Math.sqrt(least);
}
