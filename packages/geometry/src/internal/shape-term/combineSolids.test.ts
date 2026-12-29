import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { AutoMovieGeometryPhysics } from "../../physics/dynamics/AutoMovieGeometryPhysics";
import { orient2d } from "../binary64/orient2d";

test("joins crossed rods without counting the overlap twice in the analytic reference", () => {
  const radius = 0.01;
  const height = 0.08;
  const overlap = 16 * radius * radius * radius / 3;
  const joined = 2 * Math.PI * radius * radius * height - overlap;
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  let previous = Infinity;
  for (const count of [16, 32]) {
    const deviation = radius * (1 - Math.cos(Math.PI / (count - 0.5)));
    const made = AutoMovieGeometryModel.buildForms({
      shape: { type: "cylinder", height, radius, deviation }, physical: true,
    });
    assert.ok(made.success);
    const { volume, solid } = made.value[0]!;
    assert.ok(solid?.kind === "hull");
    assert.equal(solid.points.length, 2 * count);
    assert.ok(Math.abs(2 * volume - overlap - joined) < 1e-18);
    const contact = AutoMovieGeometryPhysics.prepareShapePairContact(solid, solid);
    const crossed = contact(origin, {
      ...origin, rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    assert.ok(crossed.distance < 0);

    // At each shared z the polygonal intersection is a square. Integrate
    // its piecewise quadratic area, including both halves of the section.
    let faceted = 0;
    for (let i = 0; i < count / 4; ++i) {
      const a = solid.points[i]!;
      const b = solid.points[i + 1]!;
      faceted += 8 * (b.z - a.z) * (a.x * a.x + a.x * b.x + b.x * b.x) / 3;
    }
    assert.ok(faceted > 0 && overlap - faceted > 0 && overlap - faceted < previous);
    previous = overlap - faceted;

    // At half a facet, the exact orientation predicate places the point
    // of tangency of the circles outside the supplied polygon.
    const angle = Math.PI / count;
    const x = radius * Math.cos(angle), z = radius * Math.sin(angle);
    const a = solid.points[0]!, b = solid.points[1]!;
    assert.ok(orient2d(a.x, a.z, b.x, b.z, x, z) < 0);
    const tangent = contact(origin, { position: { x: 2 * x, y: 0, z: 2 * z }, rotation });
    assert.ok(tangent.distance > 0);
    assert.ok(Math.abs(tangent.distance - 2 * radius * (1 - Math.cos(angle))) < 1e-14);
  }
  const box = AutoMovieGeometryModel.buildForms({
    shape: { type: "box", width: 1, depth: 1, height: 1 }, physical: true,
  });
  assert.ok(box.success);
  const solid = box.value[0]!.solid!;
  const contact = AutoMovieGeometryPhysics.prepareShapePairContact(solid, solid);
  const adjacent = contact(origin, { position: { x: 1, y: 0, z: 0 }, rotation });
  assert.ok(adjacent.distance === 0);
  assert.equal(adjacent.pointA.x, 0.5);
  assert.equal(adjacent.pointB.x, 0.5);
});
