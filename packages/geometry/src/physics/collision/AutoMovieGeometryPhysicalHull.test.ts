import { ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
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
   * nearest point, bounds and span agree with closed forms.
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

test("hull readers follow in-place point edits and undo without changing retained distances", () => {
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: factory.rotation };
  const probe = { x: 4, y: 0, z: 0 };
  for (const n of [8, 16]) {
    for (const supplied of [false, true]) {
      const points = Array.from({ length: n }, (_, i) => ({
        x: i & 1 ? 1 : -1,
        y: i & 2 ? 1 : -1,
        z: i < 8 ? (i & 4 ? 1 : -1) : (i & 4 ? 0.5 : -0.5),
      }));
      const initial = supplied ? AutoMovieGeometryPhysicalHullFaces.build(points) : undefined;
      const shape = factory.shape("box", "wood", still.position, points, initial);
      assert.equal(shape.kind, "hull");
      const retained = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(still);
      const a = { x: 2, y: 4, z: 0 };
      const b = { x: 5, y: 1, z: 0 };
      const beforeEdit = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(still)(a, b);
      const original = shape.hull!;
      if (initial) assert.equal(original, initial);
      let previous = original;
      let builds = 0;
      for (const scale of [1, 2, 1]) {
        for (const point of points) point.x = Math.sign(point.x) * scale;
        const current: IAutoMoviePhysicalHullFaces.IHull = shape.hull!;
        if (current !== previous) ++builds;
        previous = current;
        assert.equal(shape.points, points);
        const next = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(still);
        const fresh = AutoMovieGeometryPhysicalHull.prepareNearest(points, false);
        assert.equal(next(probe, probe), fresh(probe));
        assert.equal(current.radius, Math.sqrt(scale * scale + 2));
        assert.equal(retained(probe, probe), 3);
        if (scale === 2) assert.equal(retained(a, b), beforeEdit);
        for (let i = 0; i < n; ++i) {
          assert.equal(next(probe, probe), 4 - scale);
          assert.equal(shape.hull, current);
        }
      }
      assert.equal(builds, 2);
      points.splice(1, 1, { x: 3, y: -1, z: -1 });
      const replaced: IAutoMoviePhysicalHullFaces.IHull = shape.hull!;
      assert.notEqual(replaced, previous);
      assert.equal(AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(still)(
        { x: 3, y: -1, z: -1 }, { x: 3, y: -1, z: -1 },
      ), 0);
      points.pop();
      assert.notEqual(shape.hull, replaced);
      assert.equal(retained(probe, probe), 3);
    }
  }
});

test("hull readers check each coordinate once per preparation and never during probes", () => {
  for (const n of [8, 16]) {
    let reads = 0;
    const points = Array.from({ length: n }, (_, i) => ({
      get x(): number { ++reads; return i & 1 ? 1 : -1; },
      get y(): number { ++reads; return i & 2 ? 1 : -1; },
      get z(): number { ++reads; return (i & 4 ? 1 : -1) * (i < 8 ? 1 : 0.5); },
    }));
    const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
    const still = { position: { x: 0, y: 0, z: 0 }, rotation: factory.rotation };
    const shape = factory.shape("box", "wood", still.position, points);
    assert.equal(reads, 0);
    const prepare = () => AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance(shape)(still);
    const probe = { x: 2, y: 0, z: 0 };
    for (let pass = 0; pass < 2; ++pass) {
      reads = 0;
      const query = prepare();
      const setup = reads;
      for (let i = 0; i < n; ++i) assert.equal(query(probe, probe), 1);
      assert.equal(reads, setup);
      assert.ok(setup <= 3 * n, `${setup} coordinate reads for ${n} points`);
    }
    reads = 0;
    AutoMovieGeometryPhysicalHullFaces.build(points);
    assert.ok(reads > 3 * n);
  }
});

test("nearest freezes face, edge and corner distances across point edits without rereading coordinates", () => {
  const factory = AutoMovieGeometryPhysicalHull.createShapeFactory();
  for (const n of [8, 16]) {
    let extent = 1, reads = 0, calls = 0;
    const points = Array.from({ length: n }, (_, i) => ({
      get x() { ++reads; return i & 1 ? extent : -extent; },
      get y() { ++reads; return i & 2 ? 1 : -1; },
      get z() { ++reads; return (i & 4 ? 1 : -1) * (i < 8 ? 1 : 0.5); },
    }));
    const position = factory.offset(() => { ++calls; return points[7]!; }, () => { ++calls; return points[0]!; });
    assert.deepEqual(position, { x: 2, y: 2, z: 2 });
    assert.equal(calls, 2);
    const shape = factory.shape("sample", "wood", position, points);
    assert.equal(shape.kind, "hull");
    const retained = AutoMovieGeometryPhysicalHull.prepareNearest(points);
    for (extent of [1, 2, 1]) {
      const initial: NonNullable<typeof shape.hull> = shape.hull!;
      assert.equal(shape.hull, initial);
      const scalar = AutoMovieGeometryPhysicalHull.prepareNearest(points, false);
      const full = AutoMovieGeometryPhysicalHull.prepareNearest(points);
      const setup = reads;
      for (const [y, z, expected] of [[0, 0, 1], [2, 0, Math.SQRT2], [2, 2, Math.sqrt(3)]] as const) {
        const p = { x: extent + 1, y, z };
        const hit = full(p);
        assert.equal(hit.distance, scalar(p));
        assert.ok(Math.abs(hit.distance - expected) < ROUNDING);
        assert.deepEqual(hit.point, { x: extent, y: Math.min(y, 1), z: Math.min(z, 1) });
      }
      for (const dx of [-2 * Number.EPSILON, 0, 2 * Number.EPSILON]) {
        const p = { x: extent + dx, y: 0, z: 0 };
        assert.equal(full(p).distance, dx);
        assert.equal(scalar(p), dx);
      }
      assert.equal(retained({ x: 3, y: 0, z: 0 }).distance, 2);
      assert.equal(reads, setup);
      for (let i = 0; i < n; ++i)
        assert.equal(AutoMovieGeometryPhysicalHull.prepareNearest(points, false)({ x: 3, y: 0, z: 0 }), 3 - extent);
      assert.ok(reads - setup >= 3 * n * n);
    }
  }
});
