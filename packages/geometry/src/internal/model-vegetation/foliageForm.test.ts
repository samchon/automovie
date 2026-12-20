import type { IAutoMovieModelShapeFoliage } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { convexForm } from "../model-form/convexForm";
import { identity } from "../rigid-transforms/transform/identity";
import { foliageForm } from "./foliageForm";

const flower: IAutoMovieModelShapeFoliage = {
  type: "foliage", seed: 12, blade: { length: 1, rows: 1, bend: 90,
    widths: [{ at: 0, width: 0.1 }, { at: 1, width: 0.1 }] },
  place: { type: "rosette", at: { part: null }, count: 1, divergence: 90,
    radius: { inner: 0, outer: 0 }, pitch: { inner: 0, outer: 0 } },
};

function build(shape: IAutoMovieModelShapeFoliage, id: string = "leaf") {
  return foliageForm(id, shape, () => ({
    element: { id: "soil", shape: { type: "convex", points: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    ] } },
    frame: identity(), forms: [convexForm([
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
    ])],
  }), identity);
}

test("a quarter-turn midrib keeps its arc length and a variation belongs to the blade id", (): void => {
  const { geometry } = build(flower);
  assert.ok(geometry.type === "mesh");
  const tip = geometry.mesh.positions.slice(-3);
  assert.ok(Math.abs(tip[1]! - 2 / Math.PI) < 1e-14);
  assert.ok(Math.abs(tip[2]! + 2 / Math.PI) < 1e-14);
  const varied = { ...flower, vary: { turn: 30, tone: 0.1 }, shade: { cell: 1 } };
  assert.deepEqual(build(varied), build(varied));
  assert.notDeepEqual(build(varied), build(varied, "petal"));
});

test("only the sloping face of a tetrahedron bears leaves, excluding its three cuts", (): void => {
  const { geometry } = build({ ...flower, place: { type: "cover", part: "soil", index: 1, pitch: 0 } });
  assert.ok(geometry.type === "mesh");
  assert.equal(geometry.mesh.indices!.length, 9 * 6);
  const p = geometry.mesh.positions;
  for (let start = 0; start < p.length; start += 12)
    assert.ok(Math.abs(p[start]! + p[start + 1]! + p[start + 2]! - 1) < 1e-12);
});

test("zero area, missing rows and excessive rosette sizes refuse before emission", (): void => {
  assert.throws(() => build({ ...flower, blade: { ...flower.blade, widths: [{ at: 0, width: 0 }, { at: 1, width: 0 }] } }));
  assert.throws(() => build({ ...flower, blade: { ...flower.blade, rows: 0 } }));
  assert.ok(flower.place.type === "rosette");
  const place = flower.place;
  assert.throws(() => build({ ...flower, place: { ...place, count: 0xffffffff } }));
  assert.throws(() => build({ ...flower, place: { ...place, count: 3 },
    blade: { ...flower.blade, rows: 1_000_000_000 } }), /vertex count/);
  assert.throws(() => build({ ...flower, shade: { cell: Number.MIN_VALUE } }), /shade cell/);
});

test("crossed blades retain off-grid corners and share each on-grid row once", (): void => {
  const { geometry } = build({ ...flower, blade: { ...flower.blade, rows: 2, crossed: true,
    widths: [{ at: 0, width: 0 }, { at: 0.25, width: 0.1 }, { at: 0.5, width: 0.2 }, { at: 1, width: 0 }] },
    vary: { tone: 0.2 } });
  assert.ok(geometry.type === "mesh");
  assert.equal(geometry.mesh.positions.length, 2 * 6 * 3);
  assert.equal(geometry.mesh.indices!.length, 2 * 4 * 3);
  assert.equal(geometry.mesh.colors!.length, geometry.mesh.positions.length);
});
