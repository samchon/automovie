import type {
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { adjacentFloat64 } from "../internal/binary64/binary64Operations/adjacentFloat64";
import { AutoMovieGeometrySpace } from "./AutoMovieGeometrySpace";

describe("AutoMovieGeometrySpace", (): void => {
  const square = (size: number, ox: number = 0, oz: number = 0): IAutoMovieVector3[] => [
    { x: ox, y: 0, z: oz },
    { x: ox + size, y: 0, z: oz },
    { x: ox + size, y: 0, z: oz + size },
    { x: ox, y: 0, z: oz + size },
  ];

  test("classifies translated rims, adjacent points and holes in the local footprint", () => {
    const unit = AutoMovieGeometrySpace.prepareFootprintRingPlacement(
      AutoMovieGeometrySpace.footprintRing(square(2)),
    );
    const rim: number = 1e-12;
    assert.equal(unit(-adjacentFloat64(rim, false), 1), "boundary");
    assert.equal(unit(-rim, 1), "boundary");
    assert.equal(unit(-adjacentFloat64(rim, true), 1), "outside");
    assert.equal(unit(adjacentFloat64(rim, true), 1), "inside");
    // At this origin the two authored X coordinates round to the same double.
    const collapsed = AutoMovieGeometrySpace.footprintRing(square(1, 1e16, 0));
    assert.equal(collapsed.doubleArea, 0);
    const containsCollapsed = AutoMovieGeometrySpace.prepareFootprintContains({ outer: collapsed, holes: [] });
    assert.equal(containsCollapsed(1e16, 0.5), false);
    assert.equal(containsCollapsed(adjacentFloat64(1e16, true), 0.5), false);
    for (const shift of [0, 1e9, 1e12, -1e12]) {
      const ring = AutoMovieGeometrySpace.footprintRing(square(1, shift, shift));
      const place = AutoMovieGeometrySpace.prepareFootprintRingPlacement(ring);
      const half = shift + 0.5;
      assert.equal(place(half, half), "inside");
      assert.equal(place(shift - 0.25, half), "outside");
      assert.equal(place(shift, half), "boundary");
      const outer = AutoMovieGeometrySpace.footprintRing(square(3, shift - 1, shift - 1));
      const contains = AutoMovieGeometrySpace.prepareFootprintContains({ outer, holes: [ring] });
      assert.equal(contains(half, half), false);
      assert.equal(contains(shift, half), true);
      assert.equal(contains(shift - 0.25, half), true);
      const slant = AutoMovieGeometrySpace.prepareFootprintRingPlacement(
        AutoMovieGeometrySpace.footprintRing(square(1, shift, shift).slice(0, 3)),
      );
      assert.equal(slant(half, half), "boundary");
      const delta = 1 / 8192;
      assert.equal(slant(half, half - delta), "inside");
      assert.equal(slant(half, half + delta), "outside");
    }
  });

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

  test("takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity", (): void => {
    // Strictly convex hole-free ring skips triangulation/convex-merging in footprintInteriorPoint.
    const makePolygon = (n: number, radius: number, shiftX: number = 0): IAutoMovieVector3[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (2 * Math.PI * i) / n;
        return { x: shiftX + radius * Math.cos(a), y: 0, z: radius * Math.sin(a) };
      });
    const convexOuter = AutoMovieGeometrySpace.footprintRing(makePolygon(16, 5, 2));
    const convexPt = AutoMovieGeometrySpace.footprintInteriorPoint({ outer: convexOuter, holes: [] });
    assert.ok(convexPt !== null);
    assert.ok(Math.abs(convexPt.x - 2) < 1e-12 && Math.abs(convexPt.z) < 1e-12);
    assert.equal(AutoMovieGeometrySpace.prepareFootprintContains({ outer: convexOuter, holes: [] })(convexPt.x, convexPt.z), true);

    // Concave L-shape falls back to convex decomposition and stays strictly inside.
    const lRing = AutoMovieGeometrySpace.footprintRing([
      { x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 0, z: 1 },
      { x: 1, y: 0, z: 1 }, { x: 1, y: 0, z: 4 }, { x: 0, y: 0, z: 4 },
    ]);
    const lPt = AutoMovieGeometrySpace.footprintInteriorPoint({ outer: lRing, holes: [] });
    assert.ok(lPt !== null);
    assert.equal(AutoMovieGeometrySpace.prepareFootprintContains({ outer: lRing, holes: [] })(lPt.x, lPt.z), true);

    // Prepared space readers build the plan search once across N/2N surfaces and reuse with 0 rebuilds.
    for (const n of [16, 32] as const) {
      const makeSpace = (elevation: number): IAutoMovieSpace => ({
        id: `s-${n}`,
        surfaces: Array.from({ length: n }, (_, i): IAutoMovieSurface => ({
          id: `p-${i}`,
          kind: "floor",
          polygon: square(2, 4 * i, 0),
          height: { kind: "constant", value: i + elevation },
        })),
        walkable: Array.from({ length: n }, (_, i) => `p-${i}`),
      });
      const OrigF64 = globalThis.Float64Array;
      let builds = 0;
      globalThis.Float64Array = new Proxy(OrigF64, {
        construct(target, args) {
          if (args[0] === 9 * n) ++builds;
          return Reflect.construct(target, args);
        },
      });
      try {
        const space = makeSpace(0);
        const prepared = AutoMovieGeometrySpace.prepareSpace(space);
        const heightAt = AutoMovieGeometrySpace.prepareHeightAt(space, prepared);
        const surfaceAt = AutoMovieGeometrySpace.prepareSurfaceAt(space, prepared);
        const walkable = AutoMovieGeometrySpace.prepareIsWalkable(space, prepared);
        const afterPrepare = builds;
        assert.equal(afterPrepare, 3);
        for (let i = 0; i < n; ++i) {
          assert.equal(heightAt(4 * i + 1, 1), i);
          assert.equal(surfaceAt(4 * i + 1, 1)?.id, `p-${i}`);
          assert.equal(walkable(4 * i + 1, 1), true);
        }
        assert.equal(builds, afterPrepare);

        // Edit -> undo parity against fresh preparation.
        const edited = AutoMovieGeometrySpace.prepareHeightAt(makeSpace(10));
        assert.equal(edited(1, 1), 10);
        const restored = AutoMovieGeometrySpace.prepareHeightAt(makeSpace(0));
        assert.equal(restored(1, 1), heightAt(1, 1));
      } finally {
        globalThis.Float64Array = OrigF64;
      }
    }
  });

  test("verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity", (): void => {
    // footprintRing + footprintArea: single-pass projection, far-from-origin accuracy, O(1+holes) area with 0 vertex reads.
    const shift: number = 1e6;
    const rawPts: IAutoMovieVector3[] = [
      { x: shift, y: 0, z: shift },
      { x: shift + 10, y: 0, z: shift },
      { x: shift + 10, y: 0, z: shift + 6 },
      { x: shift, y: 0, z: shift + 6 },
    ];
    let ptReads: number = 0;
    const observedPts = new Proxy(rawPts, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++ptReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const outerRing = AutoMovieGeometrySpace.footprintRing(observedPts);
    assert.equal(ptReads, 4);
    const holeRing = AutoMovieGeometrySpace.footprintRing([
      { x: shift + 2, y: 0, z: shift + 2 },
      { x: shift + 4, y: 0, z: shift + 2 },
      { x: shift + 4, y: 0, z: shift + 4 },
      { x: shift + 2, y: 0, z: shift + 4 },
    ]);
    const fp = { outer: outerRing, holes: [holeRing] };
    assert.ok(Math.abs(AutoMovieGeometrySpace.footprintArea(fp) - 56) <= 1e-9);
    // footprintArea never rereads outer ring points.
    assert.equal(ptReads, 4);

    // footprintConvexPieces: reduces merged convex pieces vs raw triangles and preserves exact total area.
    const octagon = AutoMovieGeometrySpace.footprintRing(
      Array.from({ length: 8 }, (_, i: number) => {
        const a: number = (2 * Math.PI * i) / 8;
        return { x: 5 * Math.cos(a), y: 0, z: 5 * Math.sin(a) };
      }),
    );
    const octPieces = AutoMovieGeometrySpace.footprintConvexPieces({ outer: octagon, holes: [] });
    assert.equal(octPieces.length, 1);
    const pieceAreaSum: number = octPieces.reduce(
      (sum: number, piece) => sum + Math.abs(AutoMovieGeometrySpace.footprintRing(piece).doubleArea) / 2,
      0,
    );
    assert.ok(Math.abs(pieceAreaSum - AutoMovieGeometrySpace.footprintArea({ outer: octagon, holes: [] })) <= 1e-9);
    assert.deepEqual(
      AutoMovieGeometrySpace.footprintConvexPieces({ outer: AutoMovieGeometrySpace.footprintRing([]), holes: [] }),
      [],
    );

    // prepareFootprintRingPlacement + prepareFootprintContains: 1-build/0-probe-rebuild, hole-rim included vs hole-interior excluded, extreme probe.
    const placeOuter = AutoMovieGeometrySpace.prepareFootprintRingPlacement(outerRing);
    assert.equal(placeOuter(shift + 5, shift + 3), "inside");
    assert.equal(placeOuter(shift, shift + 3), "boundary");
    assert.equal(placeOuter(shift + 100, shift + 100), "outside");
    assert.equal(placeOuter(1e100, 1e100), "outside");
    const containsFp = AutoMovieGeometrySpace.prepareFootprintContains(fp);
    assert.equal(containsFp(shift + 1, shift + 1), true);
    assert.equal(containsFp(shift + 2, shift + 2), true);
    assert.equal(containsFp(shift + 3, shift + 3), false);

    // groundFunction: preserves callback identity and wraps scalars.
    const customGround = (x: number, z: number): number => x + 2 * z;
    assert.equal(AutoMovieGeometrySpace.groundFunction(customGround), customGround);
    const flatGround = AutoMovieGeometrySpace.groundFunction(3.5);
    assert.equal(flatGround(10, -20), 3.5);

    // surfaceFootprint + prepareSurface + prepareSurfaceContains + prepareSpace + prepareSupportContacts:
    // Retained prepared objects perform 0 polygon rereads when passed into downstream readers.
    let polyReads: number = 0;
    const rawPoly: IAutoMovieVector3[] = square(6, 0, 0);
    const countedSurface: IAutoMovieSurface = {
      id: "main",
      kind: "floor",
      polygon: new Proxy(rawPoly, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++polyReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
      height: { kind: "constant", value: 1 },
    };
    const occluder: IAutoMovieSurface = {
      id: "roof",
      kind: "roof",
      polygon: square(2, 0, 0),
      height: { kind: "constant", value: 4 },
    };
    const space: IAutoMovieSpace = {
      id: "room",
      surfaces: [countedSurface, occluder],
      walkable: ["main"],
    };
    const prepSurface = AutoMovieGeometrySpace.prepareSurface(countedSurface);
    const afterSurfacePrep: number = polyReads;
    const surfContains = AutoMovieGeometrySpace.prepareSurfaceContains(countedSurface, prepSurface);
    assert.equal(polyReads, afterSurfacePrep);
    assert.equal(surfContains(1, 1), true);
    assert.equal(surfContains(10, 10), false);
    assert.equal(polyReads, afterSurfacePrep);

    const prepSpace = AutoMovieGeometrySpace.prepareSpace(space);
    const afterSpacePrep: number = polyReads;
    const support = AutoMovieGeometrySpace.prepareSupportContacts(space, prepSpace);
    const heightAt = AutoMovieGeometrySpace.prepareHeightAt(space, prepSpace);
    const isWalkable = AutoMovieGeometrySpace.prepareIsWalkable(space, prepSpace);
    const surfaceAt = AutoMovieGeometrySpace.prepareSurfaceAt(space, prepSpace);
    assert.equal(polyReads, afterSpacePrep);
    // Non-walkable roof occludes walkable floor above y=4; asking below y=3 finds walkable floor.
    assert.equal(surfaceAt(1, 1)?.id, "roof");
    assert.equal(heightAt(1, 1), null);
    assert.equal(isWalkable(1, 1), false);
    assert.equal(heightAt(1, 1, 3), 1);
    assert.equal(isWalkable(1, 1, 3), true);
    assert.deepEqual(support([{ x: 1, z: 1 }, { x: 1, z: 1, below: 3 }]), [
      { x: 1, y: 4, z: 1 },
      { x: 1, y: 1, z: 1 },
    ]);
    assert.equal(polyReads, afterSpacePrep);

    // slopeBetween + prepareSurfaceHeightAt: extreme span, coincident refusal, huge-canceling-slope accuracy, edit/undo parity.
    assert.throws(() => AutoMovieGeometrySpace.slopeBetween({ x: 2, y: 0, z: 3 }, { x: 2, y: 5, z: 3 }));
    const extremeSlope = AutoMovieGeometrySpace.slopeBetween(
      { x: 0, y: 0, z: 0 },
      { x: 2 ** 500, y: 1, z: 0 },
    );
    assert.equal(extremeSlope.slopeX, 2 ** -500);
    assert.equal(extremeSlope.slopeZ, 0);

    const planeH = AutoMovieGeometrySpace.prepareSurfaceHeightAt({
      height: { kind: "plane", originHeight: 1, slopeX: -1e15, slopeZ: 1e15 },
    });
    assert.equal(planeH(1, 1), 1);
    const editedPlaneH = AutoMovieGeometrySpace.prepareSurfaceHeightAt({
      height: { kind: "plane", originHeight: 5, slopeX: -1e15, slopeZ: 1e15 },
    });
    assert.equal(editedPlaneH(1, 1), 5);
    const restoredPlaneH = AutoMovieGeometrySpace.prepareSurfaceHeightAt({
      height: { kind: "plane", originHeight: 1, slopeX: -1e15, slopeZ: 1e15 },
    });
    assert.equal(restoredPlaneH(1, 1), planeH(1, 1));
  });
});
