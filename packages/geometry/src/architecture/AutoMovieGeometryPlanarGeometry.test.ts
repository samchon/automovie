import assert from "node:assert/strict";
import { IAutoMovieOpeningProfile, IAutoMovieVector2 } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieGeometryPlanarGeometry } from "./AutoMovieGeometryPlanarGeometry";

describe("AutoMovieGeometryPlanarGeometry containment", (): void => {
  /**
   * Containment includes boundary contact but refuses an edge leaving through
   * vertices of a concave host, even when every inner corner is contained.
   *
   * Scenarios:
   * 1. A rectangle crosses the exterior interval between two notch vertices.
   * 2. Reversing either winding, or placing the exiting edge endpoints exactly
   *    on the two notch vertices, preserves that refusal.
   * 3. A rectangle ending on the notch floor remains contained.
   * 4. Identical rings and a convex ring touching its host remain contained.
   * 5. An outside corner and a proper edge crossing are refused.
   * 6. Empty inner rings contain no offending points; nonempty rings cannot fit
   *    inside an empty host.
   * 7. A finite concave CCW profile with an inward arc retains a conservative
   *    hull containing the independently derived arc point and interior witness.
   * 8. Reversed winding preserves that bound; outward and two-arc zero-area
   *    chord rings retain their expanded bounds.
   */
  test("containment includes boundary contact but refuses an edge leaving through vertices of a concave host, even when every inner corner is contained", (): void => {
    const host: IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 3, y: 4 },
      { x: 3, y: 2 },
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 1, y: 4 },
      { x: 0, y: 4 },
    ];
    const spanning: IAutoMovieVector2[] = [
      { x: 0.5, y: 0.5 },
      { x: 3.5, y: 0.5 },
      { x: 3.5, y: 2 },
      { x: 0.5, y: 2 },
    ];
    for (const inner of [spanning, [...spanning].reverse()])
      for (const outer of [host, [...host].reverse()])
        assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(inner, outer), false, "vertex-only notch exit is refused");
    const endpoints: IAutoMovieVector2[] = [
      { x: 1, y: 0.5 },
      { x: 3, y: 0.5 },
      { x: 3, y: 2 },
      { x: 1, y: 2 },
    ];
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(endpoints, host), false, "notch vertices at inner endpoints still refuse");
    const flush: IAutoMovieVector2[] = [
      { x: 0.5, y: 0.5 },
      { x: 3.5, y: 0.5 },
      { x: 3.5, y: 1 },
      { x: 0.5, y: 1 },
    ];
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(flush, host), true, "notch-floor contact is contained");
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(host, host), true, "identical concave rings are contained");
    const square: IAutoMovieVector2[] = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
    ];
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(spanning, square), true, "convex boundary contact is contained");
    const exterior: IAutoMovieVector2[] = [
      { x: -1, y: 0 },
      ...flush.slice(1),
    ];
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(exterior, host), false, "outside corner is refused");
    const crossing: IAutoMovieVector2[] = spanning.map(
      (point: IAutoMovieVector2): IAutoMovieVector2 => ({
        x: point.x,
        y: point.y + 0.1,
      }),
    );
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(crossing, host), false, "proper notch crossing is refused");
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside([], host), true, "empty inner ring has no exterior point");
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonInside(flush, []), false, "empty host cannot contain a nonempty ring");
    const profile: IAutoMovieOpeningProfile = {
      outline: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 3, y: -1 },
        { x: 3, y: 2 },
        { x: -1, y: 2 },
        { x: -1, y: -1 },
      ],
      bulges: [0.5, 0, 0, 0, 0, 0],
    };
    const hull: IAutoMovieVector2[] = AutoMovieGeometryPlanarGeometry.outlineHull(
      profile,
    );
    assert.ok(AutoMovieGeometryPlanarGeometry.polygonIsSimple(hull));
    const arcPoint: IAutoMovieVector2 = {
      x: 0.1,
      y: Math.sqrt(1.25 ** 2 - 0.9 ** 2) - 0.75,
    };
    assert.ok(AutoMovieGeometryPlanarGeometry.placeInRing(arcPoint, hull) >= 0, "conservative hull contains the actual inward arc");
    assert.ok(AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0.1, y: 0.2 }, hull) >= 0, "conservative hull contains void above the inward arc");
    const reversed: IAutoMovieOpeningProfile = {
      outline: [...profile.outline].reverse(),
      bulges: [0, 0, 0, 0, -0.5, 0],
    };
    assert.ok(AutoMovieGeometryPlanarGeometry.placeInRing(
        arcPoint,
        AutoMovieGeometryPlanarGeometry.outlineHull(reversed),
      ) >= 0, "inward arc remains enclosed after winding and bulge reversal");
    const outward: IAutoMovieOpeningProfile = {
      outline: profile.outline,
      bulges: [-0.5, 0, 0, 0, 0, 0],
    };
    assert.ok(AutoMovieGeometryPlanarGeometry.placeInRing(
        { x: arcPoint.x, y: -arcPoint.y },
        AutoMovieGeometryPlanarGeometry.outlineHull(outward),
      ) >= 0, "outward arc still uses an expanded conservative bound");
    const circle: IAutoMovieOpeningProfile = {
      outline: [
        { x: -1, y: 0 },
        { x: 1, y: 0 },
      ],
      bulges: [1, 1],
    };
    const circleHull: IAutoMovieVector2[] = AutoMovieGeometryPlanarGeometry.outlineHull(
      circle,
    );
    assert.ok(AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 1 }, circleHull) >= 0 &&
        AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: -1 }, circleHull) >= 0, "two half-turn arcs retain both radius-one extrema");
  });

  test("varies unrelated planar polygons, scales and degenerate rings across all public operations", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const rect: readonly IAutoMovieVector2[] = [
        { x: 1 * scale, y: 2 * scale },
        { x: 5 * scale, y: 2 * scale },
        { x: 5 * scale, y: 8 * scale },
        { x: 1 * scale, y: 8 * scale },
      ];
      const tol: number = 1e-11 * scale;

      // outlineCentroid (CCW, CW, zero-area collinear fallback, empty -> NaN)
      const cCcw: IAutoMovieVector2 =
        AutoMovieGeometryPlanarGeometry.outlineCentroid(rect);
      const cCw: IAutoMovieVector2 =
        AutoMovieGeometryPlanarGeometry.outlineCentroid([...rect].reverse());
      assert.ok(Math.abs(cCcw.x - 3 * scale) <= tol && Math.abs(cCcw.y - 5 * scale) <= tol);
      assert.ok(Math.abs(cCw.x - 3 * scale) <= tol && Math.abs(cCw.y - 5 * scale) <= tol);

      // planarRounding scales linearly with coordinate reach
      const rounding: number = AutoMovieGeometryPlanarGeometry.planarRounding(rect);
      assert.ok(rounding > 0 && rounding < 1e-12 * scale);

      // planarSide, pointOnSegment, segmentsMeet
      assert.equal(
        AutoMovieGeometryPlanarGeometry.planarSide(rect[0]!, rect[1]!, rect[2]!),
        1,
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.planarSide(rect[1]!, rect[0]!, rect[2]!),
        -1,
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.planarSide(rect[0]!, rect[1]!, {
          x: 3 * scale,
          y: 2 * scale,
        }),
        0,
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.pointOnSegment(
          { x: 3 * scale, y: 2 * scale },
          rect[0]!,
          rect[1]!,
        ),
        true,
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.pointOnSegment(
          { x: 6 * scale, y: 2 * scale },
          rect[0]!,
          rect[1]!,
        ),
        false,
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.segmentsMeet(
          { x: 0, y: 0 },
          { x: 2 * scale, y: 2 * scale },
          { x: 0, y: 2 * scale },
          { x: 2 * scale, y: 0 },
        ),
        "cross",
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.segmentsMeet(
          { x: 0, y: 0 },
          { x: 2 * scale, y: 0 },
          { x: 2 * scale, y: 0 },
          { x: 2 * scale, y: 2 * scale },
        ),
        "touch",
      );
      assert.equal(
        AutoMovieGeometryPlanarGeometry.segmentsMeet(
          { x: 0, y: 0 },
          { x: 1 * scale, y: 0 },
          { x: 2 * scale, y: 0 },
          { x: 3 * scale, y: 0 },
        ),
        null,
      );

      // polygonBounds & polygonShortestEdge
      const bounds = AutoMovieGeometryPlanarGeometry.polygonBounds(rect);
      assert.deepEqual(bounds, {
        min: { x: 1 * scale, y: 2 * scale },
        max: { x: 5 * scale, y: 8 * scale },
      });
      assert.ok(
        Math.abs(
          AutoMovieGeometryPlanarGeometry.polygonShortestEdge(rect) - 4 * scale,
        ) <= tol,
      );

      // polygonIsSimple & polygonsOverlap
      assert.equal(AutoMovieGeometryPlanarGeometry.polygonIsSimple(rect), true);
      const bowtie: readonly IAutoMovieVector2[] = [
        { x: 0, y: 0 },
        { x: 2 * scale, y: 2 * scale },
        { x: 2 * scale, y: 0 },
        { x: 0, y: 2 * scale },
      ];
      assert.equal(AutoMovieGeometryPlanarGeometry.polygonIsSimple(bowtie), false);

      const shifted: readonly IAutoMovieVector2[] = rect.map(
        (p: IAutoMovieVector2): IAutoMovieVector2 => ({
          x: p.x + 10 * scale,
          y: p.y,
        }),
      );
      const touching: readonly IAutoMovieVector2[] = rect.map(
        (p: IAutoMovieVector2): IAutoMovieVector2 => ({
          x: p.x + 4 * scale,
          y: p.y,
        }),
      );
      assert.equal(AutoMovieGeometryPlanarGeometry.polygonsOverlap(rect, shifted), false);
      assert.equal(AutoMovieGeometryPlanarGeometry.polygonsOverlap(rect, touching), true);
      assert.equal(AutoMovieGeometryPlanarGeometry.polygonsOverlap(rect, rect), true);
    }

    // Degenerate / empty ring no-value behavior
    const emptyCentroid: IAutoMovieVector2 =
      AutoMovieGeometryPlanarGeometry.outlineCentroid([]);
    assert.ok(Number.isNaN(emptyCentroid.x) && Number.isNaN(emptyCentroid.y));
    assert.deepEqual(
      AutoMovieGeometryPlanarGeometry.outlineCentroid([
        { x: 0, y: 0 },
        { x: 4, y: 0 },
      ]),
      { x: 2, y: 0 },
    );
    assert.equal(AutoMovieGeometryPlanarGeometry.planarRounding([]), 0);
    assert.equal(AutoMovieGeometryPlanarGeometry.polygonShortestEdge([]), Infinity);
    assert.deepEqual(AutoMovieGeometryPlanarGeometry.polygonBounds([]), {
      min: { x: Infinity, y: Infinity },
      max: { x: -Infinity, y: -Infinity },
    });
    assert.equal(AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, []), -1);
  });
});
