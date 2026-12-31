import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

const SHAPE = AutoMovieArchetypeSword.SHAPES.longsword;

/** Read the physical stations of the model and the drawn corners of the interchangeable part. */
const halves = (build: AutoMovieArchetypeSword.IShape): number[][] => {
  const kind = "longsword";
  const { model } = prepareArchetype(AutoMovieArchetypeSword.create({ kind, model: "crecy", build }));
  const stations = new Set<number>();
  for (const { id, name } of model.parts)
    if (name === "blade")
      for (const point of model.cells.get(id)!.points) stations.add(point.y);
  const fixture = openPartFixture({
    sword: AutoMovieArchetypePart.use(AutoMovieArchetypeSword.part({ kind, model: "crecy", build, kg: 1.39 }), { detail: "high" }),
  });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("sword"));
    const blade = scene.parts.find(({ id, name }) =>
      name === "blade" || id === "blade" || id === "blade:blade" || id.startsWith('["blade:blade",'));
    assert.ok(blade && blade.geometry.type === "mesh");
    const { positions } = blade.geometry.mesh;
    // The Crecy blade is 900 mm long. The part draws it about the middle of its bar.
    return [...stations].sort((a, b) => a - b).map((height) => {
      const points = new Map<string, { x: number; z: number }>();
      for (let i = 0; i < positions.length; i += 3) {
        if (Math.abs(positions[i + 1]! + 0.45 - height) > 1e-12) continue;
        const x = positions[i]!;
        const z = positions[i + 2]!;
        points.set(`${x},${z}`, { x, z });
      }
      assert.ok(points.size > 0, `no drawn corners at ${height} m`);
      // Traverse the positive flat from the true edge, then return along the other flat.
      return [...points.values()].sort((a, b) =>
        Math.sign(b.x) - Math.sign(a.x) || Math.sign(a.x) * (b.z - a.z),
      ).map(({ x }) => x);
    });
  } finally {
    fixture.close();
  }
};

test("hollows both flats by a fuller that keeps its depth, then runs out", (): void => {
  const plain: number[][] = halves(SHAPE);
  const cut: number[][] = halves({
    ...SHAPE,
    fuller: { place: 0, width: 0.4, depth: 0.5, full: 0.4, ends: 0.7 },
  });
  // The shoulder, the two places where the fuller changes, the point's foot, its half and its end.
  assert.equal(plain.length, 4);
  assert.equal(cut.length, plain.length + 2);
  const [shoulder, full, ends, foot] = cut as [number[], number[], number[], number[]];
  const ridge: number = 0.5 * SHAPE.thickness;
  assert.equal(shoulder.length, 10);
  assert.ok(Math.abs(shoulder[2]! - 0.5 * ridge) <= 1e-12);
  assert.ok(Math.abs(shoulder[7]! + 0.5 * ridge) <= 1e-12);
  // Its rims lie on the plain flat, thicker than its bottom.
  const edge: number = 0.5 * SHAPE.edgeThickness;
  assert.ok(Math.abs(shoulder[1]! - (edge + 0.6 * (ridge - edge))) <= 1e-12);
  assert.ok(full[2]! < full[1]! && full[2]! < full[3]!);
  assert.ok(ends[2]! > ends[1]! && ends[2]! > ends[3]!);
  assert.ok(Math.abs(foot[2]! - plain[1]![1]!) <= 1e-12);
  assert.ok(cut.every((section) => section.length === shoulder.length));
});

test("keeps the ridge beside a fuller that lies off it", (): void => {
  const [shoulder] = halves({
    ...SHAPE,
    ridge: -0.3,
    fuller: { place: 0.1, width: 0.2, depth: 0.5, full: 0.5, ends: 1 },
  }) as [number[]];
  assert.equal(shoulder.length, 12);
  assert.ok(Math.abs(shoulder[4]! - 0.5 * SHAPE.thickness) <= 1e-12);
});

test("shares the ridge with a rim and clips the runout to the body", () => {
  const sections = halves({
    ...SHAPE,
    ridge: 0.125,
    fuller: { place: 0, width: 0.25, depth: 0.5, full: 0, ends: 0.94 },
  });
  assert.equal(sections.length, 4);
  assert.ok(sections.every((section) => section.length === 10));
  assert.ok(Math.abs(sections[0]![1]! - 0.5 * SHAPE.thickness) <= 1e-12);
});
