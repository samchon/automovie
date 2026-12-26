import { ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryPhysics } from "../dynamics/AutoMovieGeometryPhysics";
import { AutoMovieGeometryPhysicalHull } from "./AutoMovieGeometryPhysicalHull";
import { AutoMovieGeometryPhysicalHullFaces } from "./AutoMovieGeometryPhysicalHullFaces";

/** The rounding of a chain of some thousand operations on values of order one. */
const ROUNDING: number = ulps(1, 2 ** 12);
/** The rounding that an iteration or a long sum of some million operations gathers on such values. */
const ACCUMULATED: number = ulps(1, 2 ** 22);

/**
 * How far the distance of two shapes may stand from its closed form, as a share
 * of their size, which is about a metre here. Its readers are the audit of a
 * movement and the solver of a reach. The finest distance either is asked for is
 * the 0.0001 m to which a chain by itself reaches its target.
 */
const SHAPE_DISTANCE: number = 1e-4;

describe("AutoMovieGeometryPhysicalHull.createShapeFactory", (): void => {
  /**
   * A convex hull shape is read like the other shape kinds: its faces, mass,
   * nearest point, bounds, span and distance to another shape agree with
   * closed forms.
   *
   * Scenarios:
   *
   * 1. A box's eight corners with one point on a face and one point inside give six
   *    faces and eight vertices, the inside point reported buried by its depth of
   *    0.1 m, the centre at the origin, the corner radius and the 0.1 m inscribed
   *    depth.
   * 2. The same box moved to (1, 2, 3) has volume 0.08 m3, its centroid there and
   *    the principal moments per unit mass of a 1 x 0.4 x 0.2 m cuboid about the
   *    box's own axes; the unit tetrahedron has volume 1/6 and centroid (1/4,
   *    1/4, 1/4).
   * 3. A point 0.3 m off a face, a point 0.07 m inside and a point off a corner read
   *    the hand distance, surface point and normal, with the hull turned a
   *    quarter turn by its pose. Three segments verify exterior, touching and
   *    interior distances under two composed turns for both a hull and a box.
   * 4. The hull's world bounds equal the box's, and the span of each kind along an
   *    axis and a diagonal is the hand value.
   * 5. Shape pairs read their hand distance in either order: two spheres, two
   *    overlapping capsules, two cubes face to face, and two cubes turned so that
   *    a pair of skew edges are their nearest features, as boxes and as hulls.
   * 6. A prepared pair retains its original hull after the points are replaced.
   *    Preparing the narrower hull gives the new gap.
   */
  test("a convex hull shape is read like the other shape kinds", (): void => {
    const still: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    };
    const half: IAutoMovieVector3 = { x: 0.5, y: 0.2, z: 0.1 };
    function corners(h: IAutoMovieVector3): IAutoMovieVector3[] {
      return [-1, 1].flatMap((x: number): IAutoMovieVector3[] =>
        [-1, 1].flatMap((y: number): IAutoMovieVector3[] =>
          [-1, 1].map(
            (z: number): IAutoMovieVector3 => ({
              x: h.x * x,
              y: h.y * y,
              z: h.z * z,
            }),
          ),
        ),
      );
    }
    function close(
      a: IAutoMovieVector3,
      b: IAutoMovieVector3,
      e: number = ACCUMULATED,
    ): boolean {
      return (
        AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(a, b)) <= e
      );
    }
    const vertices: IAutoMovieVector3[] = corners(half);
    function hullOf(
      points: IAutoMovieVector3[],
      transform: IAutoMovieRigidTransform = still,
    ): IAutoMoviePhysicalShape {
      return {
        id: "hull",
        material: "solid",
        transform,
        kind: "hull",
        points,
      };
    }
    function boxOf(
      h: IAutoMovieVector3,
      transform: IAutoMovieRigidTransform = still,
    ): IAutoMoviePhysicalShape {
      return {
        id: "box",
        material: "solid",
        transform,
        kind: "box",
        halfExtents: h,
      };
    }

    // 1. Faces, vertices and the buried point.
    const faces: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.build([
        ...vertices,
        { x: 0.5, y: 0, z: 0 },
        { x: 0.1, y: 0, z: 0 },
      ]);
    assert.ok(faces.faces.length === 6 &&
        faces.vertices.length === 8 &&
        faces.faces.every(
          (face: IAutoMoviePhysicalHullFaces.IFace): boolean =>
            face.loop.length === 4,
        ) &&
        Math.abs(faces.buried - 0.1) < ROUNDING &&
        close(faces.centre, { x: 0, y: 0, z: 0 }, ROUNDING) &&
        Math.abs(faces.radius - Math.sqrt(0.3)) < ROUNDING &&
        Math.abs(faces.depth - 0.1) < ROUNDING &&
        AutoMovieGeometryPhysicalHullFaces.build(vertices).buried <=
          faces.tolerance, "box hull faces");

    // A factory hull shares the group's rotation and reads its scalar distance.
    const factory: ReturnType<
      typeof AutoMovieGeometryPhysicalHull.createShapeFactory
    > = AutoMovieGeometryPhysicalHull.createShapeFactory();
    const native: IAutoMoviePhysicalShape = factory.shape(
      "native",
      "solid",
      factory.offset(
        () => still.position,
        () => still.position,
      ),
      vertices,
    );
    const scalar: AutoMovieGeometryPhysics.SegmentDistance =
      AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(native)(still);
    const inward: IAutoMovieVector3 = { x: 0, y: 0, z: 0.07 };
    assert.equal(native.transform.rotation, factory.rotation);
    assert(Math.abs(scalar(inward, inward) + 0.03) < ROUNDING);
    // 2. Mass properties.
    const moved: IAutoMovieVector3[] = vertices.map(
      (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieGeometryVector3.add(p, { x: 1, y: 2, z: 3 }),
    );
    const mass: ReturnType<typeof AutoMovieGeometryPhysics.hullFacesMass> =
      AutoMovieGeometryPhysics.hullFacesMass(AutoMovieGeometryPhysicalHullFaces.build(moved));
    const axes: IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ];
    assert.ok(Math.abs(mass.volume - 0.08) < ROUNDING &&
        close(
          mass.centerOfMass,
          { x: 1, y: 2, z: 3 },
          ROUNDING,
        ) &&
        Math.abs(mass.inertia.x - (0.16 + 0.04) / 12) <
          ROUNDING &&
        Math.abs(mass.inertia.y - (1 + 0.04) / 12) < ROUNDING &&
        Math.abs(mass.inertia.z - (1 + 0.16) / 12) < ROUNDING &&
        axes.every(
          (axis: IAutoMovieVector3): boolean =>
            Math.abs(
              Math.abs(
                AutoMovieGeometryVector3.dot(
                  AutoMovieGeometryQuaternion.rotateVector(
                    mass.inertiaRotation,
                    axis,
                  ),
                  axis,
                ),
              ) - 1,
            ) < ACCUMULATED,
        ), "cuboid mass properties");
    const tetrahedron: ReturnType<typeof AutoMovieGeometryPhysics.hullFacesMass> =
      AutoMovieGeometryPhysics.hullFacesMass(
        AutoMovieGeometryPhysicalHullFaces.build([{ x: 0, y: 0, z: 0 }, ...axes]),
      );
    assert.ok(Math.abs(tetrahedron.volume - 1 / 6) < ROUNDING &&
        close(
          tetrahedron.centerOfMass,
          { x: 0.25, y: 0.25, z: 0.25 },
          ROUNDING,
        ), "tetrahedron volume and centroid");

    // 3. Nearest point, normal and distance. A quarter turn about Y carries the
    // hull's local X to world -Z and its local Z to world +X.
    const aboutY = AutoMovieGeometryQuaternion.prepareAxisAngle(axes[1]!);
    const aboutZ = AutoMovieGeometryQuaternion.prepareAxisAngle(axes[2]!);
    const quarterY: IAutoMovieRigidTransform["rotation"] = aboutY(90);
    const quarter: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 3 },
      rotation: quarterY,
    };
    const hull: IAutoMoviePhysicalShape = hullOf(vertices);
    const nearest: ReturnType<
      typeof AutoMovieGeometryPhysics.preparePhysicalShapeNearest
    > = AutoMovieGeometryPhysics.preparePhysicalShapeNearest(hull);
    function point(
      pose: IAutoMovieRigidTransform,
      p: IAutoMovieVector3,
    ): IAutoMoviePhysicalShapeNearest.IResult {
      return nearest(pose, p, p);
    }
    const off: IAutoMoviePhysicalShapeNearest.IResult = point(quarter, {
      x: 0,
      y: 0,
      z: 3.8,
    });
    const within: IAutoMoviePhysicalShapeNearest.IResult = point(quarter, {
      x: 0.03,
      y: 0,
      z: 3.3,
    });
    const corner: IAutoMoviePhysicalShapeNearest.IResult = point(still, {
      x: 0.8,
      y: 0.6,
      z: 0.4,
    });
    assert.ok(Math.abs(off.distance - 0.3) < ACCUMULATED &&
        close(off.point, { x: 0, y: 0, z: 3.5 }) &&
        close(off.normal, { x: 0, y: 0, z: 1 }) &&
        Math.abs(within.distance + 0.07) < ACCUMULATED &&
        close(within.point, { x: 0.1, y: 0, z: 3.3 }) &&
        close(within.normal, { x: 1, y: 0, z: 0 }) &&
        Math.abs(corner.distance - Math.sqrt(0.34)) <
          ACCUMULATED &&
        close(corner.point, half) &&
        close(
          corner.normal,
          AutoMovieGeometryVector3.scale(
            { x: 0.3, y: 0.4, z: 0.3 },
            1 / Math.sqrt(0.34),
          ),
        ), "hull nearest readings");
    const pose: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: quarterY,
    };
    const transform: IAutoMovieRigidTransform = {
      position: { x: 0.1, y: -0.2, z: 0.3 },
      rotation: aboutZ(90),
    };
    const turnedHull: IAutoMoviePhysicalShape = hullOf(vertices, transform);
    const turnedBox: IAutoMoviePhysicalShape = boxOf(half, transform);
    const hullDistance: AutoMovieGeometryPhysics.SegmentDistance =
      AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(turnedHull)(
        pose,
      );
    const boxDistance: AutoMovieGeometryPhysics.SegmentDistance =
      AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(turnedBox)(pose);
    // The composed centre is (1.3, 1.8, 2.9), with world X half extent 0.1.
    function faceParallel(x: number, expected: number): boolean {
      const a: IAutoMovieVector3 = { x, y: 1.5, z: 2.9 };
      const b: IAutoMovieVector3 = { x, y: 2.1, z: 2.9 };
      return (
        Math.abs(hullDistance(a, b) - expected) < SHAPE_DISTANCE &&
        Math.abs(boxDistance(a, b) - expected) < SHAPE_DISTANCE
      );
    }
    assert.ok(faceParallel(1.6, 0.2) && faceParallel(1.4, 0) && faceParallel(1.35, -0.05), "signed segment distances under the composed frame");

    // 4. Bounds and spans.
    const hullBounds: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(turnedHull)(pose);
    const boxBounds: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieGeometryPhysics.preparePhysicalShapeBounds(turnedBox)(pose);
    const diagonal: IAutoMovieVector3 = {
      x: Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0,
    };
    function spans(
      read: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeSpan>,
      axis: IAutoMovieVector3,
      low: number,
      high: number,
    ): boolean {
      const [lo, hi]: readonly [number, number] = read(still, axis);
      return (
        Math.abs(lo - low) < ROUNDING &&
        Math.abs(hi - high) < ROUNDING
      );
    }
    const hullSpan: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeSpan> =
      AutoMovieGeometryPhysics.preparePhysicalShapeSpan(hull);
    const boxSpan: typeof hullSpan =
      AutoMovieGeometryPhysics.preparePhysicalShapeSpan(boxOf(half));
    const rod: IAutoMoviePhysicalShape = {
      id: "capsule",
      material: "solid",
      transform: still,
      kind: "capsule",
      radius: 0.1,
      halfLength: 0.3,
    };
    const rodSpan: typeof hullSpan =
      AutoMovieGeometryPhysics.preparePhysicalShapeSpan(rod);
    const sphereSpan: typeof hullSpan = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(
      {
        id: "sphere",
        material: "solid",
        transform: {
          position: { x: 2, y: 0, z: 0 },
          rotation: still.rotation,
        },
        kind: "sphere",
        radius: 0.2,
      },
    );
    const along: number = 0.7 * Math.SQRT1_2;
    assert.ok(close(hullBounds.min, boxBounds.min, ROUNDING) &&
        close(hullBounds.max, boxBounds.max, ROUNDING) &&
        spans(hullSpan, axes[0]!, -0.5, 0.5) &&
        spans(hullSpan, diagonal, -along, along) &&
        spans(boxSpan, diagonal, -along, along) &&
        spans(rodSpan, axes[1]!, -0.4, 0.4) &&
        spans(rodSpan, axes[0]!, -0.1, 0.1) &&
        spans(sphereSpan, axes[0]!, 1.8, 2.2), "bounds and spans");

    // 5. Shape pairs.
    function at(
      x: number,
      rotation: IAutoMovieRigidTransform["rotation"] = still.rotation,
    ): IAutoMovieRigidTransform {
      return {
        position: { x, y: 0, z: 0 },
        rotation,
      };
    }
    const cube: IAutoMovieVector3 = { x: 0.5, y: 0.5, z: 0.5 };
    function preparePair(
      a: IAutoMoviePhysicalShape,
      b: IAutoMoviePhysicalShape,
    ): (
      poseA: IAutoMovieRigidTransform,
      poseB: IAutoMovieRigidTransform,
      expected: number,
    ) => boolean {
      const forward: ReturnType<
        typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance
      > = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(a, b);
      const reverse: typeof forward =
        AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(b, a);
      return (poseA, poseB, expected): boolean =>
        Math.abs(forward(poseA, poseB) - expected) < SHAPE_DISTANCE &&
        Math.abs(reverse(poseB, poseA) - expected) < SHAPE_DISTANCE;
    }
    function ball(radius: number): IAutoMoviePhysicalShape {
      return {
        id: "sphere",
        material: "solid",
        transform: still,
        kind: "sphere",
        radius,
      };
    }
    const box: IAutoMoviePhysicalShape = boxOf(cube);
    const cubeHull: IAutoMoviePhysicalShape = hullOf(corners(cube));
    const balls = preparePair(ball(0.2), ball(0.3));
    const rods = preparePair(rod, rod);
    const boxes = preparePair(box, box);
    const mixed = preparePair(cubeHull, box);
    const hulls = preparePair(cubeHull, cubeHull);
    // Cube A turned 45 degrees about Y shows the edge along Y at x = 0.5 sqrt 2;
    // cube B at x = 3 turned 45 degrees about Z shows the edge along Z at
    // x = 3 - 0.5 sqrt 2. The two edges are skew and nearest at their middles.
    const skew: number = 3 - Math.SQRT2;
    const turnedY: IAutoMovieRigidTransform = at(0, aboutY(45));
    const turnedZ: IAutoMovieRigidTransform = at(3, aboutZ(45));
    const apart: IAutoMovieRigidTransform = at(2);
    assert.ok(balls(still, at(1), 0.5) &&
        rods(still, at(0.15), -0.05) &&
        boxes(still, apart, 1) &&
        mixed(still, apart, 1) &&
        boxes(turnedY, turnedZ, skew) &&
        mixed(turnedY, turnedZ, skew) &&
        hulls(turnedY, turnedZ, skew), "shape pair distances");

    const raw: IAutoMoviePhysicalShapeHull = {
      id: "raw cube",
      kind: "hull",
      material: "solid",
      transform: still,
      points: corners(cube),
    };
    const original: ReturnType<
      typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance
    > = AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(raw, box);
    raw.points = corners({ ...cube, x: 0.25 });
    const narrower: typeof original =
      AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(raw, box);
    assert.ok(Math.abs(original(still, apart) - 1) < SHAPE_DISTANCE &&
        Math.abs(narrower(still, apart) - 1.25) < SHAPE_DISTANCE &&
        raw.hull === undefined, "pair preparation retains the hull geometry");
  });

  test("prepareNearest reports full contact and scalar signed distances across shapes, scales and degenerate refusal", (): void => {
    for (const scale of [1e-3, 1, 1e3]) {
      const boxPts: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) =>
        [-1, 1].flatMap((y: number) =>
          [-1, 1].map((z: number): IAutoMovieVector3 => ({
            x: x * scale,
            y: y * scale,
            z: z * scale,
          })),
        ),
      );
      const full = AutoMovieGeometryPhysicalHull.prepareNearest(boxPts);
      const scalar = AutoMovieGeometryPhysicalHull.prepareNearest(boxPts, false);

      const probes: readonly {
        readonly p: IAutoMovieVector3;
        readonly expected: number;
      }[] = [
        { p: { x: 0.25 * scale, y: 0, z: 0 }, expected: -0.75 * scale },
        { p: { x: 2.5 * scale, y: 0.2 * scale, z: -0.3 * scale }, expected: 1.5 * scale },
        { p: { x: 4 * scale, y: 5 * scale, z: scale }, expected: 5 * scale },
      ];
      for (const { p, expected } of probes) {
        const hit = full(p);
        const dist: number = scalar(p);
        assert.ok(Math.abs(hit.distance - expected) <= 1e-9 * scale);
        assert.ok(Math.abs(dist - expected) <= 1e-9 * scale);
        const nLen: number = Math.sqrt(
          hit.normal.x * hit.normal.x +
            hit.normal.y * hit.normal.y +
            hit.normal.z * hit.normal.z,
        );
        assert.ok(Math.abs(nLen - 1) <= 1e-12);
      }

      const tetraPts: IAutoMovieVector3[] = [
        { x: 0, y: 0, z: 0 },
        { x: scale, y: 0, z: 0 },
        { x: 0, y: scale, z: 0 },
        { x: 0, y: 0, z: scale },
      ];
      assert.ok(
        AutoMovieGeometryPhysicalHull.prepareNearest(tetraPts, false)({
          x: 0.1 * scale,
          y: 0.1 * scale,
          z: 0.1 * scale,
        }) < 0,
      );
    }

    const flat = AutoMovieGeometryPhysicalHull.prepareNearest([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ]);
    assert.throws(() => flat({ x: 0, y: 0, z: 1 }), /span a volume/);
  });
});

test("prepares new distances from replacement points without altering an earlier hull reader", () => {
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: factory.rotation };
  const mismatches: [number, string, string, number, number][] = [];
  for (const size of [0.125, 8])
    for (const axis of ["x", "z"] as const) {
      const corners = (radius: number) => [-1, 1].flatMap(x =>
        [-1, 1].flatMap(y => [-1, 1].map(z =>
          ({ x: radius * x, y: radius * y, z: radius * z }))));
      const probe = { ...still.position, [axis]: 2 * size };
      for (const stage of ["before", "after", "supplied", "cleared", "fresh"]) {
        const points = corners(size);
        const shape = factory.shape(
          "volume", "solid", still.position, points,
          stage === "supplied" ? AutoMovieGeometryPhysicalHullFaces.build(points) : undefined,
        );
        assert.equal(shape.kind, "hull");
        const prepare = (value: IAutoMoviePhysicalShape) =>
          AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(value)(still);
        const previous = stage === "before" ? undefined : prepare(shape);
        if (previous) assert.equal(previous(probe, probe), size);
        const narrow = corners(size / 2);
        if (stage === "cleared") delete shape.hull;
        if (stage !== "fresh") shape.points = narrow;
        const next = prepare(stage === "fresh"
          ? factory.shape("replacement", "solid", still.position, narrow)
          : shape);
        const actual = next(probe, probe);
        const expected = 1.5 * size;
        if (actual !== expected) mismatches.push([size, axis, stage, actual, expected]);
        if (previous) assert.equal(previous(probe, probe), size);
      }
    }
  assert.deepEqual(mismatches, []);
});

test("places scaled hulls from two live origins and keeps the supplied face owner", () => {
  for (const size of [0.125, 16]) {
    const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
    const origins: string[] = [];
    const position = factory.offset(
      () => {
        origins.push("world");
        return { x: 12 * size, y: 3 * size, z: -3 * size };
      },
      () => {
        origins.push("parent");
        return { x: 8 * size, y: 5 * size, z: -4 * size };
      },
    );
    assert.deepEqual(origins, ["world", "parent"]);
    const points: IAutoMovieVector3[] = [
      { x: 0, y: 0, z: 0 }, { x: 2 * size, y: 0, z: 0 },
      { x: 0, y: 3 * size, z: 0 }, { x: 0, y: 0, z: 4 * size },
    ];
    const lazy = factory.shape("a", "rigid", position, points);
    assert.equal(lazy.kind, "hull");
    assert.equal(lazy.hull?.faces.length, 4);
    const fixed = factory.shape("b", "other", position, points, lazy.hull);
    assert.equal(fixed.kind, "hull");
    assert.equal(fixed.hull, lazy.hull);
    for (const shape of [fixed, lazy]) {
      assert.equal(shape.transform.rotation, factory.rotation);
      const bounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)({
        position: { x: -4 * size, y: 2 * size, z: -size },
        rotation: AutoMovieGeometryQuaternion.identity(),
      });
      for (const [axis, length] of [["x", 2], ["y", 3], ["z", 4]] as const) {
        assert.ok(Math.abs(bounds.min[axis]) <= ROUNDING * size);
        assert.ok(Math.abs(bounds.max[axis] - length * size) <= ROUNDING * size);
      }
    }
    const thrown = new Error("missing world placement");
    assert.throws(() => factory.offset(
      () => { throw thrown; },
      () => { throw new Error("read after refusal"); },
    ), (error: unknown) => error === thrown);
  }
});
