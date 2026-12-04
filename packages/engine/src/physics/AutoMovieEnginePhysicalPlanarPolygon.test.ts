import { AutoMovieEnginePhysicalPlanarPolygon as Polygon } from "@automovie/engine";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const square: readonly Polygon.IPoint[] = [at(-1, -1), at(-1, 1), at(1, 1), at(1, -1)];

describe("hull and planar measurements", () => {
  it("removes duplicates and points along an edge while keeping clockwise order", () => {
    const result = Polygon.hull([at(2, 1), at(0, 0), at(1, 0), at(2, 0), at(0, 1), at(0, 0)]);
    assert.equal(result.length, 4);
    assert.deepEqual([...result].sort((a, b) => a.x - b.x || a.y - b.y), [
      at(0, 0), at(0, 1), at(2, 0), at(2, 1),
    ]);
    const winding = result.reduce((sum, current, index) => {
      const next = result[(index + 1) % result.length]!;
      return sum + current.x * next.y - next.x * current.y;
    }, 0);
    assert.equal(winding, -4);
  });

  it("measures the area and area centroid of a trapezoid", () => {
    const trapezoid = [at(0, 0), at(1, 1), at(3, 1), at(4, 0)];
    assert.equal(Polygon.area(trapezoid), 3);
    assert.equal(Polygon.area([at(1, 1)]), 0);
    assert.equal(Polygon.area([]), 0);
    const centre = Polygon.centroid(trapezoid);
    assert.equal(centre.x, 2);
    assert.ok(Math.abs(centre.y - 4 / 9) <= 1e-12);
  });
});

describe("planar queries", () => {
  it("finds the visible chain only from outside", () => {
    const visible = Polygon.prepareVisible(square);
    assert.deepEqual(visible(at(3, 0)), [at(1, -1), at(1, 1)]);
    assert.equal(visible(at(0, 0)), undefined);
  });

  it("includes the boundary and projects only points beyond it", () => {
    const inside = Polygon.prepareInside(square);
    const distance = Polygon.prepareSignedDistance(square);
    const project = Polygon.prepareProject(square);
    assert.equal(inside(at(1, 0.5)), true);
    assert.equal(inside(at(1.01, 0)), false);
    assert.equal(distance(at(0, 0)), -1);
    assert.equal(distance(at(3, 0)), 2);
    assert.deepEqual(project(at(3, 0)), at(1, 0));
    assert.deepEqual(project(at(0.5, 0)), at(0.5, 0));
  });

  it("intersects overlapping squares and distinguishes disjoint squares", () => {
    const translated = (x: number, y: number): Polygon.IPoint[] =>
      square.map((p) => at(p.x + x, p.y + y));
    const overlap = Polygon.intersect(square, translated(1.5, 1.5));
    assert.equal(Polygon.area(overlap), 0.25);
    assert.deepEqual(Polygon.intersect(square, translated(3, 0)), []);
  });

  it("shrinks a square to a smaller square or a point and shortens a segment", () => {
    assert.equal(Polygon.area(Polygon.shrink(square, 0.5)), 1);
    assert.deepEqual(Polygon.shrink(square, 1.5), [at(0, 0)]);
    const segment = Polygon.shrink([at(0, 0), at(1, 0)], 0.25);
    assert.deepEqual(segment, [at(0.25, 0), at(0.75, 0)]);
  });

  it("represents a square and a singleton with inclusive inequality rows", () => {
    const holds = (rows: ReturnType<typeof Polygon.rows>, p: Polygon.IPoint): boolean =>
      rows.every(({ a, b }) => a[0] * p.x + a[1] * p.y <= b);
    const bounds = Polygon.rows(square);
    assert.equal(holds(bounds, at(0, 0)), true);
    assert.equal(holds(bounds, at(3, 0)), false);
    const singleton = Polygon.rows([at(0.25, -0.5)]);
    assert.equal(holds(singleton, at(0.25, -0.5)), true);
    assert.equal(holds(singleton, at(0.26, -0.5)), false);
  });

  it("uses forward and left coordinates relative to the frame origin", () => {
    const frame: Polygon.IFrame = { origin: { x: 1, z: 2 }, forward: { x: 0, z: 1 } };
    assert.deepEqual(Polygon.prepareLocal(frame)({ x: 4, z: 1 }), at(-1, 3));
    assert.deepEqual(Polygon.prepareWorld(frame)(at(-1, 3)), { x: 4, z: 1 });
  });
});

function at(x: number, y: number): Polygon.IPoint {
  return { x, y };
}
