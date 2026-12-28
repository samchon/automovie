import type {
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySpace } from "./AutoMovieGeometrySpace";

describe("AutoMovieGeometrySpace", (): void => {
  const square = (size: number, ox: number = 0, oz: number = 0): IAutoMovieVector3[] => [
    { x: ox, y: 0, z: oz },
    { x: ox + size, y: 0, z: oz },
    { x: ox + size, y: 0, z: oz + size },
    { x: ox, y: 0, z: oz + size },
  ];

  test("footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes", (): void => {
    const outer = AutoMovieGeometrySpace.footprintRing(square(10));
    const hole = AutoMovieGeometrySpace.footprintRing(square(4, 3, 3));
    assert.ok(Math.abs(AutoMovieGeometrySpace.footprintArea({ outer, holes: [hole] }) - 84) < 1e-12);

    const surface: IAutoMovieSurface = {
      id: "deck",
      kind: "deck",
      polygon: square(6, -3, -3),
      holes: [square(2, -1, -1)],
      height: { kind: "constant", value: 1.5 },
    };
    const fp = AutoMovieGeometrySpace.surfaceFootprint(surface);
    assert.ok(Math.abs(AutoMovieGeometrySpace.footprintArea(fp) - 32) < 1e-12);

    const flat = AutoMovieGeometrySpace.groundFunction(2.25);
    assert.equal(flat(100, -50), 2.25);
    const custom = (x: number, z: number): number => 0.1 * x - 0.2 * z;
    assert.strictEqual(AutoMovieGeometrySpace.groundFunction(custom), custom);

    const plane = AutoMovieGeometrySpace.slopeBetween(
      { x: 0, y: 1, z: 0 },
      { x: 4, y: 3, z: 0 },
    );
    assert.equal(plane.kind, "plane");
    assert.ok(Math.abs(plane.slopeX - 0.5) < 1e-12);
    assert.ok(Math.abs(plane.slopeZ) < 1e-12);
    assert.throws(() =>
      AutoMovieGeometrySpace.slopeBetween({ x: 2, y: 0, z: 5 }, { x: 2, y: 3, z: 5 }),
    );
  });

  test("placement, containment, convex decomposition, and interior point handle holed and degenerate footprints", (): void => {
    const emptyRing = AutoMovieGeometrySpace.footprintRing([{ x: 0, y: 0, z: 0 }]);
    assert.equal(AutoMovieGeometrySpace.prepareFootprintRingPlacement(emptyRing)(0, 0), "outside");
    assert.equal(
      AutoMovieGeometrySpace.prepareFootprintContains({ outer: emptyRing, holes: [] })(0, 0),
      false,
    );
    assert.deepEqual(
      AutoMovieGeometrySpace.footprintConvexPieces({ outer: emptyRing, holes: [] }),
      [],
    );
    assert.equal(
      AutoMovieGeometrySpace.footprintInteriorPoint({ outer: emptyRing, holes: [] }),
      null,
    );

    const ring = AutoMovieGeometrySpace.footprintRing(square(4, -2, -2));
    const place = AutoMovieGeometrySpace.prepareFootprintRingPlacement(ring);
    assert.equal(place(0, 0), "inside");
    assert.equal(place(2, 0), "boundary");
    assert.equal(place(5, 5), "outside");

    const holedSurface: IAutoMovieSurface = {
      id: "ring",
      kind: "floor",
      polygon: square(10, -5, -5),
      holes: [square(4, -2, -2)],
      height: { kind: "constant", value: 0 },
    };
    const preparedSurf = AutoMovieGeometrySpace.prepareSurface(holedSurface);
    const contains = AutoMovieGeometrySpace.prepareSurfaceContains(holedSurface);
    assert.equal(contains(3.5, 0), true);
    assert.equal(contains(0, 0), false);
    assert.equal(contains(8, 0), false);

    const pieces = AutoMovieGeometrySpace.footprintConvexPieces(preparedSurf.footprint);
    assert.ok(pieces.length >= 4);
    let area = 0;
    for (const piece of pieces)
      area += Math.abs(piece.reduce((sum, a, i) => {
        const b = piece[(i + 1) % piece.length]!;
        return sum + a.x * b.z - a.z * b.x;
      }, 0)) / 2;
    assert.equal(area, 10 * 10 - 4 * 4);

    const pt = AutoMovieGeometrySpace.footprintInteriorPoint(preparedSurf.footprint);
    assert.ok(pt !== null && contains(pt.x, pt.z));
  });

  test("prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels", (): void => {
    const lower: IAutoMovieSurface = {
      id: "lower",
      kind: "floor",
      polygon: square(10, -5, -5),
      height: { kind: "constant", value: 0 },
    };
    const ramp: IAutoMovieSurface = {
      id: "ramp",
      kind: "ramp",
      polygon: square(4, 0, 0),
      height: AutoMovieGeometrySpace.slopeBetween(
        { x: 0, y: 2, z: 0 },
        { x: 4, y: 4, z: 0 },
      ),
    };
    const roof: IAutoMovieSurface = {
      id: "roof",
      kind: "roof",
      polygon: square(4, 0, 0),
      height: { kind: "constant", value: 6 },
    };
    const space: IAutoMovieSpace = {
      id: "multi",
      surfaces: [lower, ramp, roof],
      walkable: ["lower", "ramp"],
    };
    const prepared = AutoMovieGeometrySpace.prepareSpace(space);
    assert.equal(prepared.surfaces.length, 3);

    const rampHeight = AutoMovieGeometrySpace.prepareSurfaceHeightAt(ramp);
    assert.ok(Math.abs(rampHeight(2, 1) - 3) < 1e-12);

    const heightAt = AutoMovieGeometrySpace.prepareHeightAt(space, prepared);
    const walkable = AutoMovieGeometrySpace.prepareIsWalkable(space, prepared);
    const surfaceAt = AutoMovieGeometrySpace.prepareSurfaceAt(space, prepared);
    const support = AutoMovieGeometrySpace.prepareSupportContacts(space);

    // Without `below`, roof (non-walkable) is topmost at (2, 1).
    assert.equal(surfaceAt(2, 1)?.id, "roof");
    assert.equal(heightAt(2, 1), null);
    assert.equal(walkable(2, 1), false);

    // Asking below 5 hits the walkable ramp at height 3.
    assert.equal(surfaceAt(2, 1, 5)?.id, "ramp");
    assert.ok(Math.abs(heightAt(2, 1, 5)! - 3) < 1e-12);
    assert.equal(walkable(2, 1, 5), true);

    // Outside all surfaces returns null / false and drops the contact.
    assert.equal(surfaceAt(20, 20), null);
    assert.equal(heightAt(20, 20), null);
    assert.equal(walkable(20, 20), false);
    assert.deepEqual(
      support([
        { x: 2, z: 1, below: 5 },
        { x: -2, z: -2 },
        { x: 20, z: 20 },
      ]),
      [
        { x: 2, y: 3, z: 1 },
        { x: -2, y: 0, z: -2 },
      ],
    );
  });
});
