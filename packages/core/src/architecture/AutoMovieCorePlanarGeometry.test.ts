import assert from "node:assert/strict";
import { IAutoMovieOpeningProfile, IAutoMoviePlanarPoint, type IAutoMovieViolationCollector } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieCoreViolationCollector } from "../internal/validation-diagnostics/AutoMovieCoreViolationCollector";
import { AutoMovieCoreBuiltEnvironment } from "./AutoMovieCoreBuiltEnvironment";
import { AutoMovieCoreBuiltEnvironmentWorkflow } from "./AutoMovieCoreBuiltEnvironmentWorkflow";
import { AutoMovieCorePlanarGeometry } from "./AutoMovieCorePlanarGeometry";

describe("AutoMovieCorePlanarGeometry containment", (): void => {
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
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls polygonInside and the opening outlineHull, distinguishing vertex-only exits and permitted boundary contact. An admitted inward arc between concave corners must remain enclosed; translating its full edge inward creates an undersized hull and fails the actual arc/interior witness.
   * @evidence contracts/development/testing.md#independent-expectations The notch host excludes the interval (1,2)-(3,2) and contains y at most1. For the 2m chord/bulge0.5 arc, sagitta0.5 and radius1.25 give centre(1,-0.75), so x0.1 has y=sqrt(1.25^2-0.9^2)-0.75, below0.2; both this boundary and the interior point(0.1,0.2) must be in a conservative hull.
   * @evidence contracts/development/common.md#meaningful-documentation Crossing a concave notch fails even with boundary endpoints or reversed winding. Contacting and identical rings, empty cases and inward arc bounds exercise the remaining containment decisions.
   */
  test("containment includes boundary contact but refuses an edge leaving through vertices of a concave host, even when every inner corner is contained", (): void => {
    const host: IAutoMoviePlanarPoint[] = [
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
    const spanning: IAutoMoviePlanarPoint[] = [
      { x: 0.5, y: 0.5 },
      { x: 3.5, y: 0.5 },
      { x: 3.5, y: 2 },
      { x: 0.5, y: 2 },
    ];
    for (const inner of [spanning, [...spanning].reverse()])
      for (const outer of [host, [...host].reverse()])
        assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(inner, outer), false, "vertex-only notch exit is refused");
    const endpoints: IAutoMoviePlanarPoint[] = [
      { x: 1, y: 0.5 },
      { x: 3, y: 0.5 },
      { x: 3, y: 2 },
      { x: 1, y: 2 },
    ];
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(endpoints, host), false, "notch vertices at inner endpoints still refuse");
    const flush: IAutoMoviePlanarPoint[] = [
      { x: 0.5, y: 0.5 },
      { x: 3.5, y: 0.5 },
      { x: 3.5, y: 1 },
      { x: 0.5, y: 1 },
    ];
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(flush, host), true, "notch-floor contact is contained");
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(host, host), true, "identical concave rings are contained");
    const square: IAutoMoviePlanarPoint[] = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
    ];
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(spanning, square), true, "convex boundary contact is contained");
    const exterior: IAutoMoviePlanarPoint[] = [
      { x: -1, y: 0 },
      ...flush.slice(1),
    ];
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(exterior, host), false, "outside corner is refused");
    const crossing: IAutoMoviePlanarPoint[] = spanning.map(
      (point: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => ({
        x: point.x,
        y: point.y + 0.1,
      }),
    );
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(crossing, host), false, "proper notch crossing is refused");
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside([], host), true, "empty inner ring has no exterior point");
    assert.deepEqual(AutoMovieCorePlanarGeometry.polygonInside(flush, []), false, "empty host cannot contain a nonempty ring");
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
    const hull: IAutoMoviePlanarPoint[] = AutoMovieCorePlanarGeometry.outlineHull(
      profile,
    );
    const admitted: IAutoMovieViolationCollector = new AutoMovieCoreViolationCollector();
    AutoMovieCoreBuiltEnvironment.outlineIsClosed(
      profile.outline,
      2,
      "$input.outline",
      "opening outline",
      admitted,
    );
    AutoMovieCoreBuiltEnvironmentWorkflow.appendRegionDefects(
      hull,
      "$input.outline",
      "opening outline",
      admitted,
    );
    assert.deepEqual(admitted.items.length, 0, "finite distinct profile and its simple hull pass region admission");
    const arcPoint: IAutoMoviePlanarPoint = {
      x: 0.1,
      y: Math.sqrt(1.25 ** 2 - 0.9 ** 2) - 0.75,
    };
    assert.deepEqual(AutoMovieCorePlanarGeometry.pointInPolygon(arcPoint, hull), true, "conservative hull contains the actual inward arc");
    assert.deepEqual(AutoMovieCorePlanarGeometry.pointInPolygon({ x: 0.1, y: 0.2 }, hull), true, "conservative hull contains void above the inward arc");
    const reversed: IAutoMovieOpeningProfile = {
      outline: [...profile.outline].reverse(),
      bulges: [0, 0, 0, 0, -0.5, 0],
    };
    assert.deepEqual(AutoMovieCorePlanarGeometry.pointInPolygon(
        arcPoint,
        AutoMovieCorePlanarGeometry.outlineHull(reversed),
      ), true, "inward arc remains enclosed after winding and bulge reversal");
    const outward: IAutoMovieOpeningProfile = {
      outline: profile.outline,
      bulges: [-0.5, 0, 0, 0, 0, 0],
    };
    assert.deepEqual(AutoMovieCorePlanarGeometry.pointInPolygon(
        { x: arcPoint.x, y: -arcPoint.y },
        AutoMovieCorePlanarGeometry.outlineHull(outward),
      ), true, "outward arc still uses an expanded conservative bound");
    const circle: IAutoMovieOpeningProfile = {
      outline: [
        { x: -1, y: 0 },
        { x: 1, y: 0 },
      ],
      bulges: [1, 1],
    };
    const circleHull: IAutoMoviePlanarPoint[] = AutoMovieCorePlanarGeometry.outlineHull(
      circle,
    );
    assert.deepEqual(AutoMovieCorePlanarGeometry.pointInPolygon({ x: 0, y: 1 }, circleHull) &&
        AutoMovieCorePlanarGeometry.pointInPolygon({ x: 0, y: -1 }, circleHull), true, "two half-turn arcs retain both radius-one extrema");
  });
});
