import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCordCourseOperations } from "../../index";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

describe("AutoMovieGeometryCordCourseOperations", (): void => {
  test("cordCourse extracts an open centerline from capsules and flags flat strap boxes", (): void => {
    const capsules: readonly IAutoMoviePhysicalShape[] = [
      {
        kind: "capsule",
        id: "seg0",
        material: "rope",
        transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: STILL.rotation },
        radius: 0.02,
        halfLength: 0.5,
      },
      {
        kind: "capsule",
        id: "seg1",
        material: "rope",
        transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: STILL.rotation },
        radius: 0.015,
        halfLength: 0.5,
      },
    ];
    const rope = AutoMovieGeometryCordCourseOperations.cordCourse(capsules);
    assert.ok(rope !== null);
    assert.equal(rope.closed, false);
    assert.equal(rope.corners.length, 3);
    assert.equal(rope.radius, 0.02);
    assert.equal(rope.thinnest, 0.015);
    assert.equal(rope.flat, null);

    const strap = AutoMovieGeometryCordCourseOperations.cordCourse([
      {
        kind: "box",
        id: "strap0",
        material: "leather",
        transform: STILL,
        halfExtents: { x: 0.04, y: 0.5, z: 0.004 },
      },
    ]);
    assert.ok(strap !== null && strap.flat !== null);
    assert.ok(Math.abs(strap.flat[0]!.thickness - 0.008) < 1e-12);
    assert.ok(Math.abs(strap.flat[0]!.stiffer - 100) < 1e-9);

    assert.equal(
      AutoMovieGeometryCordCourseOperations.cordCourse([
        { kind: "sphere", id: "ball0", material: "ball", transform: STILL, radius: 0.1 },
      ]),
      null,
    );
  });

  test("cordSection detects isotropic square vs anisotropic rectangular cross sections", (): void => {
    const square = AutoMovieGeometryCordCourseOperations.cordSection(
      [
        { x: -1, y: 0, z: -1 },
        { x: 1, y: 0, z: -1 },
        { x: 1, y: 0, z: 1 },
        { x: -1, y: 0, z: 1 },
      ],
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(square !== null);
    assert.equal(square.flat, null);

    const rect = AutoMovieGeometryCordCourseOperations.cordSection(
      [
        { x: -2, y: 0, z: -0.5 },
        { x: 2, y: 0, z: -0.5 },
        { x: 2, y: 0, z: 0.5 },
        { x: -2, y: 0, z: 0.5 },
      ],
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(rect !== null && rect.flat !== null);
    assert.ok(Math.abs(rect.flat.thickness - 1) < 1e-12);
    assert.ok(Math.abs(rect.flat.stiffer - 16) < 1e-9);
  });

  test("cordCourse handles closed hull loops with shared mitred faces, flat.out sign consistency, and isolated hulls", (): void => {
    // Square ring of 4 mitred rectangular-section hulls in the XZ plane (outer radius 1.1,
    // inner radius 0.9, thickness 0.04 along Y -> flat strap normal along ±Y).
    const ringPoints = (
      x0: number,
      z0: number,
      x1: number,
      z1: number,
    ): { x: number; y: number; z: number }[] => {
      const inner = 0.9;
      const outer = 1.1;
      const hy = 0.02;
      return [
        { x: inner * x0, y: -hy, z: inner * z0 },
        { x: outer * x0, y: -hy, z: outer * z0 },
        { x: outer * x0, y: hy, z: outer * z0 },
        { x: inner * x0, y: hy, z: inner * z0 },
        { x: inner * x1, y: -hy, z: inner * z1 },
        { x: outer * x1, y: -hy, z: outer * z1 },
        { x: outer * x1, y: hy, z: outer * z1 },
        { x: inner * x1, y: hy, z: inner * z1 },
      ];
    };
    const loopHulls: readonly IAutoMoviePhysicalShape[] = [
      { kind: "hull", id: "h0", material: "band", transform: STILL, points: ringPoints(1, 1, -1, 1) },
      { kind: "hull", id: "h1", material: "band", transform: STILL, points: ringPoints(-1, 1, -1, -1) },
      { kind: "hull", id: "h2", material: "band", transform: STILL, points: ringPoints(-1, -1, 1, -1) },
      { kind: "hull", id: "h3", material: "band", transform: STILL, points: ringPoints(1, -1, 1, 1) },
    ];
    const loop = AutoMovieGeometryCordCourseOperations.cordCourse(loopHulls);
    assert.ok(loop !== null);
    assert.equal(loop.closed, true);
    assert.equal(loop.corners.length, 4);
    assert.ok(loop.flat !== null && loop.flat.length === 4);
    // Every segment aligns its flat normal to the same side of the band (no sign flips).
    const firstOut = loop.flat[0]!.out;
    for (const side of loop.flat) {
      assert.ok(Math.abs(side.thickness - 0.04) < 1e-9);
      const dot = firstOut.x * side.out.x + firstOut.y * side.out.y + firstOut.z * side.out.z;
      assert.ok(dot > 0.99, `expected consistent flat.out orientation, dot=${dot}`);
    }

    // Isolated upright round hull along +Y (square prism): upright.flat === null path.
    const uprightHull: IAutoMoviePhysicalShape = {
      kind: "hull",
      id: "post",
      material: "wood",
      transform: STILL,
      points: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 2, z: -0.1 },
        { x: 0.1, y: 2, z: -0.1 },
        { x: 0.1, y: 2, z: 0.1 },
        { x: -0.1, y: 2, z: 0.1 },
      ],
    };
    const post = AutoMovieGeometryCordCourseOperations.cordCourse([uprightHull]);
    assert.ok(post !== null);
    assert.equal(post.closed, false);
    assert.equal(post.flat, null);
    assert.equal(post.corners.length, 2);

    // Isolated flat hull running along +X (2 m long, 0.2 m wide, 0.02 m thick): triggers `farthest`.
    const slatHull: IAutoMoviePhysicalShape = {
      kind: "hull",
      id: "slat",
      material: "wood",
      transform: STILL,
      points: [
        { x: -1, y: -0.01, z: -0.1 },
        { x: 1, y: -0.01, z: -0.1 },
        { x: 1, y: -0.01, z: 0.1 },
        { x: -1, y: -0.01, z: 0.1 },
        { x: -1, y: 0.01, z: -0.1 },
        { x: 1, y: 0.01, z: -0.1 },
        { x: 1, y: 0.01, z: 0.1 },
        { x: -1, y: 0.01, z: 0.1 },
      ],
    };
    const slat = AutoMovieGeometryCordCourseOperations.cordCourse([slatHull]);
    assert.ok(slat !== null && slat.flat !== null);
    assert.equal(slat.corners.length, 2);
    assert.ok(Math.abs(Math.abs(slat.corners[1]!.x - slat.corners[0]!.x) - 2) < 1e-9);
    assert.ok(Math.abs(slat.flat[0]!.thickness - 0.02) < 1e-9);
  });

  test("cordWay parameterizes open and closed polylines, computes discrete curvature, and orthogonalizes normals", (): void => {
    // Open L-shape of two unit legs meeting at a 90-degree turn: |b - a| / |b + a| = 1,
    // so discrete curvature is 4 * 1 / (1 + 1) = 2 m^-1.
    const openWay = AutoMovieGeometryCordCourseOperations.cordWay({
      corners: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 1, z: 0 },
      ],
      closed: false,
    });
    assert.ok(Math.abs(openWay.length - 2) < 1e-12);
    assert.ok(Math.abs(openWay.bend - 2) < 1e-12);
    assert.equal(openWay.side(0.5), 0);
    assert.equal(openWay.side(1.5), 1);
    assert.equal(openWay.side(-1), 0);
    assert.equal(openWay.side(0), 0);
    assert.equal(openWay.side(1), 1);
    assert.equal(openWay.side(2), 1);
    assert.equal(openWay.side(5), 1);
    const mid = openWay.at(1.5);
    assert.ok(Math.abs(mid.x - 1) < 1e-12 && Math.abs(mid.y - 0.5) < 1e-12);
    assert.ok(Math.abs(openWay.nearest({ x: 1.4, y: 0.75, z: 0 }) - 1.75) < 1e-12);
    // Exact hit on segment 0 (distance 0) and tie at the corner both resolve to the first segment.
    assert.equal(openWay.nearest({ x: 0.5, y: 0, z: 0 }), 0.5);
    assert.equal(openWay.nearest({ x: 1, y: 0, z: 0 }), 1);

    // Extreme tiny and huge displacements exercise scaled hypotBinary64 without underflow or overflow.
    assert.ok(Math.abs(openWay.nearest({ x: 0.25, y: 1e-200, z: 0 }) - 0.25) <= 1e-12);
    assert.ok(Math.abs(openWay.nearest({ x: 1, y: 0.75, z: 1e-200 }) - 1.75) <= 1e-12);
    const hugeWay = AutoMovieGeometryCordCourseOperations.cordWay({
      corners: [
        { x: 0, y: 0, z: 0 },
        { x: 1e150, y: 0, z: 0 },
        { x: 1e150, y: 1e150, z: 0 },
      ],
      closed: false,
    });
    assert.ok(Math.abs(hugeWay.nearest({ x: 1e150, y: 0.5e150, z: 1e155 }) - 1.5e150) <= 1e138);

    // Closed unit square has perimeter 4 and curvature 2 at all four corners.
    const closedWay = AutoMovieGeometryCordCourseOperations.cordWay({
      corners: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 0, z: 1 },
        { x: 0, y: 0, z: 1 },
      ],
      closed: true,
    });
    assert.ok(Math.abs(closedWay.length - 4) < 1e-12);
    assert.ok(Math.abs(closedWay.bend - 2) < 1e-12);

    // Gram-Schmidt normal orthogonalization removes component along segment (1, 0, 0).
    const orth = AutoMovieGeometryCordCourseOperations.orthogonalizeSegmentNormal(
      { x: 0.6, y: 0.8, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
    );
    assert.ok(Math.abs(orth.x) < 1e-12 && Math.abs(orth.y - 1) < 1e-12 && Math.abs(orth.z) < 1e-12);
  });

  test("cordCourse prunes disjoint hulls via AABB and squared distance and cordWay carries previous unit edge direction", (): void => {
    const prismPoints = (cx: number, sides: number): { x: number; y: number; z: number }[] => {
      const pts: { x: number; y: number; z: number }[] = [];
      for (let k: number = 0; k < sides; ++k) {
        const angle: number = (2 * Math.PI * k) / sides;
        const x: number = cx + 0.1 * Math.cos(angle);
        const z: number = 0.1 * Math.sin(angle);
        pts.push({ x, y: 0, z }, { x, y: 1, z });
      }
      return pts;
    };
    const disjointHulls: readonly IAutoMoviePhysicalShape[] = [0, 5, 10, 15].map(
      (cx, i): IAutoMoviePhysicalShape => ({
        kind: "hull",
        id: `d${i}`,
        material: "wood",
        transform: STILL,
        points: prismPoints(cx, 12),
      }),
    );
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    let course: ReturnType<typeof AutoMovieGeometryCordCourseOperations.cordCourse>;
    try {
      course = AutoMovieGeometryCordCourseOperations.cordCourse(disjointHulls);
    } finally {
      Math.sqrt = origSqrt;
    }
    assert.ok(course !== null);
    assert.equal(course.closed, false);
    assert.equal(course.corners.length, 5);
    // 4 hulls * 24 vertices each: without AABB reject, sharedOf checks 4 * 24 * 24 = 2304 sqrt pairs.
    assert.ok(
      sqrtCalls <= 400,
      `expected <= 400 sqrt calls with AABB reject and squared distance, got ${sqrtCalls}`,
    );

    // cordWay carries previous unit direction instead of re-reading corners twice per bend.
    let cornerReads: number = 0;
    const corners = Array.from({ length: 21 }, (_, i) => ({
      get x(): number {
        if (i > 0 && i < 20) ++cornerReads;
        return i * 0.5;
      },
      y: (i % 2) * 0.5,
      z: 0,
    }));
    const way = AutoMovieGeometryCordCourseOperations.cordWay({ corners, closed: false });
    assert.ok(way.length > 0 && way.bend > 0);
    // 19 interior corners read at most twice each (once as `to`, once as `from` when building sides).
    assert.ok(
      cornerReads <= 38,
      `expected <= 38 interior corner reads in cordWay, got ${cornerReads}`,
    );
  });
});
