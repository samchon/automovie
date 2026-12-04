import { AutoMovieEnginePhysicalPlanarPolygon as Polygon } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_physics_physical_planar_polygon(): void {
  function signed(polygon: readonly Polygon.IPoint[]): number {
    return (
      polygon.reduce((sum: number, p: Polygon.IPoint, i: number): number => {
        const q: Polygon.IPoint = polygon[(i + 1) % polygon.length]!;
        return sum + p.x * q.y - q.x * p.y;
      }, 0) / 2
    );
  }

  // 1. The hull, clockwise.
  const rectangle: Polygon.IPoint[] = Polygon.hull([
    { x: 2, y: 1 },
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: 0 },
  ]);
  assert.deepEqual(rectangle.length, 4, "hull size");
  assert.ok(signed(rectangle) < 0, "hull clockwise");

  // 2. Areas and the area centroid.
  const trapezoid: Polygon.IPoint[] = Polygon.hull([
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 3, y: 1 },
    { x: 1, y: 1 },
  ]);
  assert.ok(nclose(Polygon.area(rectangle), 2, PhysicalTolerance.ROUNDING), "rectangle area");
  assert.ok(nclose(Polygon.area(trapezoid), 3, PhysicalTolerance.ROUNDING), "trapezoid area");
  assert.ok(Polygon.area([{ x: 1, y: 1 }]) === 0, "point area");
  assert.deepEqual(Polygon.area([]), 0, "empty area");
  const centre: Polygon.IPoint = Polygon.centroid(trapezoid);
  assert.ok(
    nclose(centre.x, 2, PhysicalTolerance.ROUNDING) &&
    nclose(centre.y, 8 / 18, PhysicalTolerance.ROUNDING),
    "trapezoid centroid",
  );

  // 3. The visible vertices, end to start.
  const square: Polygon.IPoint[] = Polygon.hull([
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ]);
  assert.deepEqual(
    Polygon.prepareVisible(square)({ x: 3, y: 0 }),
    [
    { x: 1, y: -1 },
    { x: 1, y: 1 },
],
    "visible",
  );
  assert.deepEqual(Polygon.prepareVisible(square)({ x: 0, y: 0 }), undefined, "none visible");

  // 4. Inside, signed distance and projection.
  assert.ok(Polygon.prepareInside(square)({ x: 1, y: 0.5 }), "boundary inside");
  assert.ok(!Polygon.prepareInside(square)({ x: 1.01, y: 0 }), "outside");
  assert.ok(
    nclose(Polygon.prepareSignedDistance(square)({ x: 0, y: 0 }), -1, PhysicalTolerance.ROUNDING) &&
    nclose(Polygon.prepareSignedDistance(square)({ x: 3, y: 0 }), 2, PhysicalTolerance.ROUNDING),
    "signed distances",
  );
  assert.deepEqual(
    Polygon.prepareProject(square)({ x: 3, y: 0 }),
    {
    x: 1,
    y: 0,
},
    "projection",
  );
  assert.deepEqual(
    Polygon.prepareProject(square)({ x: 0.5, y: 0 }),
    {
    x: 0.5,
    y: 0,
},
    "projection inside",
  );

  // 5. Intersection.
  function unit(x: number, y: number): Polygon.IPoint[] {
    return Polygon.hull([
      { x, y },
      { x: x + 1, y },
      { x: x + 1, y: y + 1 },
      { x, y: y + 1 },
    ]);
  }
  assert.ok(
    nclose(Polygon.area(Polygon.intersect(unit(0, 0), unit(0.5, 0.5))), 0.25, PhysicalTolerance.ROUNDING),
    "overlap",
  );
  assert.deepEqual(Polygon.intersect(unit(0, 0), unit(2, 0)), [], "disjoint");

  // 6. Shrink.
  assert.ok(
    nclose(Polygon.area(Polygon.shrink(square, 0.5)), 1, PhysicalTolerance.ROUNDING),
    "shrink",
  );
  assert.deepEqual(Polygon.shrink(square, 1.5).length, 1, "collapse");
  const segment: Polygon.IPoint[] = Polygon.shrink(
    [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    ],
    0.2,
  );
  assert.ok(
    nclose(segment[0]!.x, 0.2, PhysicalTolerance.ROUNDING) &&
    nclose(segment[1]!.x, 0.8, PhysicalTolerance.ROUNDING),
    "segment",
  );

  // 7. Rows.
  function holds(
    rows: { a: [number, number]; b: number }[],
    p: Polygon.IPoint,
  ): boolean {
    return rows.every(
      (row: { a: [number, number]; b: number }): boolean =>
        row.a[0] * p.x + row.a[1] * p.y <= row.b + PhysicalTolerance.ROUNDING,
    );
  }
  assert.ok(holds(Polygon.rows(square), { x: 0, y: 0 }), "rows hold centre");
  assert.ok(!holds(Polygon.rows(square), { x: 3, y: 0 }), "rows exclude");
  const point: { a: [number, number]; b: number }[] = Polygon.rows([
    { x: 0.3, y: -0.2 },
  ]);
  assert.ok(holds(point, { x: 0.3, y: -0.2 }) && !holds(point, { x: 0.31, y: -0.2 }), "point rows");

  // 8. The frame: left = up x forward.
  const frame: Polygon.IFrame = {
    origin: { x: 0, z: 0 },
    forward: { x: 0, z: 1 },
  };
  assert.deepEqual(
    Polygon.prepareLocal(frame)({ x: 1, z: 0 }),
    {
    x: 0,
    y: 1,
},
    "left",
  );
  const back: { x: number; z: number } = Polygon.prepareWorld(frame)(
    Polygon.prepareLocal(frame)({ x: 0.3, z: -0.7 }),
  );
  assert.ok(
    nclose(back.x, 0.3, PhysicalTolerance.ROUNDING) &&
    nclose(back.z, -0.7, PhysicalTolerance.ROUNDING),
    "round trip",
  );
}
