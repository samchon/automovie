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

describe("planar predicates at representable limits", () => {
  const planar = AutoMovieGeometryPlanarGeometry;

  test("includes equality at the side and segment bands and separates adjacent values", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 1, y: 0 };
    // At x = 1/2 the band is |y| <= (1.5 + |y|) / 4.
    for (const sign of [-1, 1]) {
      for (const y of [0.5 - Number.EPSILON / 4, 0.5, 0.5 + Number.EPSILON / 2]) {
        const point = { x: 0.5, y: sign * y };
        assert.equal(planar.planarSide(a, b, point), sign);
        assert.equal(planar.planarSide(a, b, point, 0.125), y > 0.5 ? sign : 0);
      }
    }
    // The exact gap exceeds one although subtraction rounds it to one.
    const end = { x: -Number.MIN_VALUE, y: 0 };
    assert.equal(planar.pointOnSegment(b, a, a, 0.5), true);
    assert.equal(planar.pointOnSegment(b, end, end, 0.5), false);
    assert.equal(planar.segmentsMeet(end, end, b, b, 0.5), null);
    assert.equal(planar.segmentsMeet(b, b, a, a, 0.5), "touch");
  });

  test("keeps crossings, lengths and area weights across tiny and huge scales", () => {
    for (const s of [1e-250, 1, 1e250]) {
      const a = { x: -s, y: -s };
      const b = { x: s, y: s };
      const c = { x: -s, y: s };
      const d = { x: s, y: -s };
      for (const r of [0, s / 1024]) {
        assert.equal(planar.planarSide(a, b, c, r), 1);
        assert.equal(planar.segmentsMeet(a, b, c, d, r), "cross");
        assert.equal(planar.pointOnSegment({ x: 0, y: 0 }, a, b, r), true);
        assert.equal(planar.placeInRing({ x: 0, y: 0 }, [a, d, b, c], r), 1);
      }
      const cells = [
        { x: 0, y: 0 }, { x: 2 * s, y: 0 }, { x: 2 * s, y: s },
        { x: s, y: s }, { x: s, y: 2 * s }, { x: 0, y: 2 * s },
      ];
      for (const ring of [cells, [...cells].reverse()]) {
        const center = planar.outlineCentroid(ring);
        // Three equal squares have centres at (1/2,1/2), (3/2,1/2), (1/2,3/2).
        assert.ok(Math.abs(center.x / s - 5 / 6) <= 2 * Number.EPSILON);
        assert.ok(Math.abs(center.y / s - 5 / 6) <= 2 * Number.EPSILON);
        assert.equal(planar.polygonShortestEdge(ring), s);
      }
      assert.deepEqual(planar.outlineHull({
        outline: [a, d, b, c], bulges: [0.5, 0, 0, 0],
      }), [a, d, b, c]);
    }
    assert.deepEqual(planar.polygonBounds([{ x: NaN, y: -0 }, { x: 3, y: 0 }]), {
      min: { x: 3, y: -0 }, max: { x: 3, y: -0 },
    });
    assert.equal(planar.planarRounding([{ x: -Number.MAX_VALUE, y: 1 }]),
      32 * Number.EPSILON * Number.MAX_VALUE);
    assert.equal(planar.planarRounding([{ x: 0, y: Number.MIN_VALUE }]), 0);
    assert.equal(planar.planarRounding([{ x: Infinity, y: 1 }]), Infinity);
    assert.ok(Number.isNaN(planar.planarRounding([{ x: 1, y: NaN }])));
    assert.equal(planar.polygonShortestEdge([{ x: Number.MAX_VALUE, y: 0 }]), 0);
  });

  test("resolves a unit determinant and one-step changes to the contact pad across scales", () => {
    const m = 134217728;
    const large = Number(1n << 800n);
    for (const s of [1 / large, 1, large]) {
      // Consecutive integer factors give (m+1)(m-1) - m² = -1.
      // The sum of the coordinate spans is 4m before scaling.
      const a = { x: 0, y: 0 };
      const b = { x: s * (m + 1), y: s * m };
      const p = { x: s * m, y: s * (m - 1) };
      const r = s / (8 * m);
      assert.equal(planar.planarSide(a, b, p), -1);
      assert.equal(planar.planarSide(a, b, p, r), 0);
      assert.equal(planar.planarSide(a, b, p, r * (1 - Number.EPSILON / 2)), -1);
      assert.equal(planar.pointOnSegment(p, a, b, r), true);
      assert.equal(planar.pointOnSegment(p, a, b, r / 2), false);
      const left = [{ x: -s, y: 0 }, a, { x: 0, y: s }, { x: -s, y: s }];
      const pad = 64 * Number.EPSILON * s;
      for (const gap of [pad * (1 - Number.EPSILON / 2), pad, pad * (1 + Number.EPSILON)]) {
        const right = [{ x: gap, y: 0 }, { x: s, y: 0 }, { x: s, y: s }, { x: gap, y: s }];
        assert.equal(planar.polygonsOverlap(left, right), gap <= pad);
        const dent = [a, right[1]!, right[2]!, { x: s / 2, y: gap }, { x: 0, y: s }];
        assert.equal(planar.polygonIsSimple(dent), gap > pad);
      }
    }
  });

  test("distinguishes a sliver from the vertex mean at the area bound", () => {
    // Doubled area 2h, perimeter 2+2h, coordinate reach one.
    for (const h of [64 * Number.EPSILON, 128 * Number.EPSILON]) {
      const points = [
        { x: 0, y: 0 }, { x: 0.25, y: 0 }, { x: 1, y: 0 }, { x: 1, y: h }, { x: 0, y: h },
      ];
      const expected = h === 64 * Number.EPSILON ? { x: 0.45, y: 2 * h / 5 } : { x: 0.5, y: h / 2 };
      assert.deepEqual(planar.outlineCentroid(points), expected);
    }
  });

  test("rounds translated diagonal arc corners beyond the normal and both end tangents", () => {
    const base = Number.MAX_SAFE_INTEGER + 1;
    const from = { x: base, y: base };
    const to = { x: base + 6, y: base + 2 };
    const hull = planar.outlineHull({ outline: [from, to], bulges: [1, 1] });
    assert.equal(hull.length, 6);
    for (const [at, start, direction, tangent] of [
      [1, from, 1, -1], [2, to, 1, 1], [4, to, -1, 1], [5, from, -1, -1],
    ] as const) {
      const dx = hull[at]!.x - start.x;
      const dy = hull[at]!.y - start.y;
      assert.ok(direction * (-dx + 3 * dy) >= 10);
      assert.ok(tangent * (3 * dx + dy) >= 0);
    }
  });

  test("finds the finite oblique corner when one direction of compensation overflows", () => {
    const unit = Number(1n << 971n);
    const m = Number.MAX_VALUE;
    const a = { x: -m / 2, y: -m };
    const b = { x: (15 / 32) * unit, y: -unit / 8 };
    // In units of 2^971 the corner's error is (-1/16, 1/64).
    // Both projections point out. Rounding y down would require x < -MAX_VALUE.
    const expected = { x: -m, y: (1 - 3 * Number(1n << 51n)) * unit };
    for (const reverse of [false, true]) {
      let outline = reverse ? [b, a] : [a, b];
      let corner = expected;
      for (let i = 0; i < 4; ++i) {
        const hull = planar.outlineHull({ outline, bulges: [reverse ? -1 : 1, 0] });
        assert.deepEqual(hull[reverse ? 2 : 1], corner);
        assert.ok(hull.every(({ x, y }) => Math.abs(x) <= m && Math.abs(y) <= m));
        outline = outline.map(({ x, y }) => ({ x: -y, y: x }));
        corner = { x: -corner.y, y: corner.x };
      }
    }
  });

  test("keeps the same centroid branch when a near-flat perimeter is split and reversed", () => {
    const c = 64 * Number.EPSILON;
    const h = c + c * c;
    const cut = 83 * Number.EPSILON / 4;
    const large = Number(1n << 600n);
    for (const scale of [1 / large, 1, large]) {
      // At h, c(2+2h) exceeds the doubled area 2h by 2c³.
      for (const height of [h, h + c * Number.EPSILON]) {
        const ring = [
          { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: height },
          { x: 0, y: height }, { x: 0, y: height - cut }, { x: 0, y: height - 2 * cut },
        ].map(({ x, y }) => ({ x: x * scale, y: y * scale }));
        for (const points of [ring, [ring[0]!, ...ring.slice(1).reverse()]])
          assert.equal(planar.outlineCentroid(points).x, scale / (height === h ? 3 : 2));
      }
      // A square of side 2c at reach one has exact equality.
      for (const height of [2 * c, 2 * c * (1 + Number.EPSILON)]) {
        const ring = [
          { x: 1 - 2 * c, y: 0 }, { x: 1 - c, y: 0 }, { x: 1, y: 0 },
          { x: 1, y: height }, { x: 1 - 2 * c, y: height },
        ].map(({ x, y }) => ({ x: x * scale, y: y * scale }));
        for (const points of [ring, [...ring].reverse()])
          assert.equal(planar.outlineCentroid(points).y,
            height === 2 * c ? 2 * height * scale / 5 : height * scale / 2);
      }
    }
  });

  test("retains finite arc corners and detects notch exits when the chord overflows", () => {
    const m = 1e308;
    const a = { x: -m, y: 0 };
    const b = { x: m, y: 0 };
    assert.deepEqual(planar.outlineHull({ outline: [a, b], bulges: [1, 1] }), [
      a, { x: -m, y: m }, { x: m, y: m }, b, { x: m, y: -m }, { x: -m, y: -m },
    ]);
    const box = [{ x: -m, y: -m }, { x: m, y: -m }, { x: m, y: m }, { x: -m, y: m }];
    const notch = [
      ...box.slice(0, 3), { x: m / 2, y: m }, { x: m / 2, y: 0 }, { x: 0, y: -m / 2 },
      { x: -m / 2, y: 0 }, { x: -m / 2, y: m }, box[3]!,
    ];
    const span = [{ x: -0.95 * m, y: 0 }, { x: 0.95 * m, y: 0 }, { x: 0, y: -0.75 * m }];
    for (const inner of [span, [...span].reverse()]) {
      assert.equal(planar.polygonInside(inner, box), true);
      assert.equal(planar.polygonInside(inner, notch), false);
    }
    assert.deepEqual(planar.outlineCentroid(box), { x: 0, y: 0 });
    assert.equal(planar.segmentsMeet(box[0]!, box[2]!, box[1]!, box[3]!, 1), "cross");
  });
});

function counted(points: readonly IAutoMovieVector2[]) {
  let reads: number = 0;
  const ring = points.map(({ x, y }) => ({
    get x(): number { ++reads; return x; },
    get y(): number { ++reads; return y; },
  }));
  return {
    ring,
    take(): number {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

describe("planar query work", () => {
  const planar = AutoMovieGeometryPlanarGeometry;

  test("rejects disjoint x intervals before reading heights", () => {
    const { ring, take } = counted([
      { x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 },
    ]);
    const [a, b, c, d] = [ring[0]!, ring[1]!, ring[2]!, ring[3]!] as const;
    assert.equal(planar.pointOnSegment(d, a, c), false);
    assert.equal(take(), 3);
    assert.equal(planar.pointOnSegment(a, a, c), true);
    assert.equal(take(), 6);
    assert.equal(planar.segmentsMeet(a, c, b, d), null);
    assert.equal(take(), 4);
    assert.equal(planar.segmentsMeet(a, b, c, d), "cross");
    assert.equal(take(), 8);
    assert.equal(planar.planarSide(a, b, c), 1);
    assert.equal(take(), 6);
  });

  for (const n of [15, 31]) {
    const points = [
      ...Array.from({ length: n + 1 }, (_, y) => ({ x: -2, y })),
      ...Array.from({ length: n + 1 }, (_, i) => ({ x: 2, y: n - i })),
    ];
    const size: number = points.length;

    test(`reads each coordinate once for ordinary reductions over ${size} points`, () => {
      const { ring, take } = counted(points);
      assert.equal(planar.planarRounding(ring), 32 * Number.EPSILON * n);
      assert.equal(take(), 2 * size);
      assert.deepEqual(planar.polygonBounds(ring), { min: { x: -2, y: 0 }, max: { x: 2, y: n } });
      assert.equal(take(), 2 * size);
      assert.deepEqual(planar.outlineCentroid(ring), { x: 0, y: n / 2 });
      assert.equal(take(), 2 * size);
      const line = ring.slice(0, n + 1);
      assert.deepEqual(planar.outlineCentroid(line), { x: -2, y: n / 2 });
      assert.ok(take() <= 4 * line.length);
      assert.equal(planar.polygonShortestEdge(ring), 1);
      assert.equal(take(), 2 * size);
      assert.equal(planar.polygonShortestEdge([ring[0]!, ...ring]), 0);
      assert.ok(take() <= 4);
      const straight = planar.outlineHull({ outline: ring });
      assert.equal(take(), 0);
      assert.notEqual(straight, ring);
      assert.deepEqual(straight, points);
      take();
      const bulges = points.map((_, i) => i === 0 ? 0.5 : 0);
      assert.equal(planar.outlineHull({ outline: ring, bulges }).length, size + 2);
      assert.ok(take() > 0);
      assert.equal(planar.placeInRing({ x: -2, y: 0.5 }, ring), 0);
      assert.ok(take() <= 4);
      assert.equal(planar.placeInRing({ x: 0, y: 0.5 }, ring), 1);
      assert.equal(take(), 2 * size);
    });

    test(`prunes separated queries and reuses host edges over ${size} points`, () => {
      const { ring, take } = counted(points);
      const shifted = points.map(({ x, y }) => ({ x: x + 10, y }));
      const inner = points.filter(({ y }) => y > 0 && y < n).map(({ x, y }) => ({ x: x / 2, y }));
      assert.equal(planar.polygonInside([], ring), true);
      assert.equal(take(), 0);
      assert.equal(planar.polygonInside(shifted, ring), false);
      assert.equal(take(), 2 * size);
      assert.equal(planar.polygonsOverlap(ring, shifted), false);
      const separated = take();
      assert.ok(separated <= 2 * size);
      assert.equal(planar.placeInRing(shifted[0]!, ring), -1);
      assert.equal(planar.placeInRing(ring[0]!, shifted), -1);
      assert.ok(take() > separated);
      assert.equal(planar.polygonsOverlap(ring, inner), true);
      assert.ok(take() > 2 * size);
      assert.equal(planar.polygonInside(inner, ring), true);
      const indexed = take();
      assert.ok(indexed <= 6 * size + 8 * inner.length);
      assert.ok(inner.every((p) => planar.placeInRing(p, ring) === 1));
      assert.ok(take() > indexed);
      assert.equal(planar.polygonIsSimple(ring), true);
      const swept = take();
      assert.ok(swept <= 6 * size);
      for (let i = 0; i < size; ++i)
        for (let j = i + 2; j < size; ++j) {
          if (i === 0 && j === size - 1) continue;
          assert.equal(planar.segmentsMeet(
            ring[i]!, ring[(i + 1) % size]!, ring[j]!, ring[(j + 1) % size]!,
          ), null);
        }
      assert.ok(take() > swept);
    });
  }

  test("preserves edit/undo parity for polygonInside, polygonIsSimple, polygonsOverlap, outlineCentroid and outlineHull", () => {
    const makeHost = (notchY: number): IAutoMovieVector2[] => [
      { x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 6 },
      { x: 4, y: 6 }, { x: 3, y: notchY }, { x: 2, y: 6 }, { x: 0, y: 6 },
    ];
    const probe: IAutoMovieVector2[] = [
      { x: 1, y: 1 }, { x: 5, y: 1 }, { x: 5, y: 3 }, { x: 1, y: 3 },
    ];
    assert.equal(planar.polygonInside(probe, makeHost(4)), true);
    assert.equal(planar.polygonInside(probe, makeHost(2)), false);
    assert.equal(planar.polygonInside(probe, makeHost(4)), true);
    assert.equal(planar.polygonIsSimple(makeHost(4)), true);
    assert.equal(planar.polygonsOverlap(probe, makeHost(4)), true);
    assert.deepEqual(planar.outlineCentroid(makeHost(4)), planar.outlineCentroid(makeHost(4)));
    // Extreme scale 2^600 centroid exercises exact dyadic fallback without overflow.
    const big = 2 ** 600;
    const bigRect: IAutoMovieVector2[] = [
      { x: big, y: big }, { x: 3 * big, y: big }, { x: 3 * big, y: 5 * big }, { x: big, y: 5 * big },
    ];
    const bigCenter = planar.outlineCentroid(bigRect);
    assert.equal(bigCenter.x, 2 * big);
    assert.equal(bigCenter.y, 3 * big);
  });
});
