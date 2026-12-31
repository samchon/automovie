import { ulps } from "@automovie/config";
import assert from "node:assert/strict";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryPhysicalHullFaces } from "./AutoMovieGeometryPhysicalHullFaces";
import { AutoMovieGeometryPhysicalShapeRay } from "./AutoMovieGeometryPhysicalShapeRay";

const IDENTITY_POSE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

describe("AutoMovieGeometryPhysicalShapeRay", (): void => {
  test("keeps the outer hit when a distant sphere lies off the ray", () => {
    const near: IAutoMoviePhysicalShape = {
      id: "near",
      material: "solid",
      transform: IDENTITY_POSE,
      kind: "sphere",
      radius: 1,
    };
    const far: IAutoMoviePhysicalShape = {
      ...near,
      id: "far",
      transform: {
        ...IDENTITY_POSE,
        position: { x: 0, y: 1152921504606846976, z: 0 },
      },
    };
    const failures: string[] = [];
    for (const shapes of [[near], [near, far], [far, near]]) {
      const surface = AutoMovieGeometryPhysicalShapeRay.prepareSurface(shapes);
      for (const x of [-1, 1]) {
        const hit = surface.read(IDENTITY_POSE.position, { x, y: 0, z: 0 });
        if (hit?.shape !== near.id || hit.distance !== 1 ||
          hit.point.x !== x || hit.point.y !== 0 || hit.point.z !== 0 ||
          hit.normal.x !== x || hit.normal.y !== 0 || hit.normal.z !== 0)
          failures.push([shapes.map((s) => s.id), x, hit?.distance].join("/"));
      }
    }
    assert.deepEqual(failures, []);
  });

  test("rejects rays outside a sphere by a squared sub-ulp offset", () => {
    const failures: string[] = [];
    const small = Math.sqrt(Number.MIN_VALUE / Number.EPSILON);
    const large = 1 / small;
    const radii = [1e-200, 1, 1e200];
    for (const edge of [small, large])
      for (const step of [-Number.EPSILON, 0, Number.EPSILON])
        radii.push(edge * (1 + step));
    for (const radius of radii) {
      const cast = AutoMovieGeometryPhysicalShapeRay.prepare({
        id: "sphere",
        material: "solid",
        transform: IDENTITY_POSE,
        kind: "sphere",
        radius,
      })(IDENTITY_POSE);
      // At y = radius, any nonzero z places the whole line outside.
      for (const y of [radius, -radius])
        for (const z of [0, radius / 1073741824, -radius / 1073741824]) {
          const hit = cast({ x: 2 * radius, y, z }, { x: -1, y: 0, z: 0 }, 4 * radius);
          if (z === 0 ? hit?.distance !== 2 * radius : hit !== undefined)
            failures.push([y, z, hit?.distance].join("/"));
        }
      // A line one relative spacing inside has two distinct crossings.
      const inside = cast(
        { x: 2 * radius, y: radius * (1 - Number.EPSILON), z: 0 },
        { x: -1, y: 0, z: 0 },
        4 * radius,
      );
      if (inside === undefined || inside.distance >= 2 * radius || inside.normal.x <= 0)
        failures.push([radius, "inside", inside?.distance].join("/"));
    }
    assert.deepEqual(failures, []);
  });

  test("distinguishes the cylinder cap with a subnormal lateral direction", () => {
    const cast = AutoMovieGeometryPhysicalShapeRay.prepareCylinder({
      from: { x: 0, y: -1, z: 0 },
      to: { x: 0, y: 1, z: 0 },
      radius: 1,
    });
    const failures: string[] = [];
    for (const x of [0, 2])
      for (const dx of [0, Number.MIN_VALUE, -Number.MIN_VALUE, 1e-300]) {
        const hit = cast({ x, y: 2, z: 0 }, { x: dx, y: -1, z: 0 }, 4);
        if (x === 0 ? hit?.distance !== 1 || hit.normal.y !== 1 : hit !== undefined)
          failures.push([x, dx, hit?.distance].join("/"));
      }
    assert.deepEqual(failures, []);
  });

  test("prepare hits and misses sphere, box, capsule and hull across poses and scales", (): void => {
    const turnY = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    for (const scale of [1e-2, 1, 100]) {
      const pose: IAutoMovieRigidTransform = {
        position: { x: 3 * scale, y: 0, z: 0 },
        rotation: turnY,
      };
      const shapes: readonly IAutoMoviePhysicalShape[] = [
        {
          id: "sphere",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "sphere",
          radius: scale,
        },
        {
          id: "box",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "box",
          halfExtents: { x: scale, y: scale, z: scale },
        },
        {
          id: "capsule",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "capsule",
          radius: scale,
          halfLength: scale,
        },
        {
          id: "hull",
          material: "solid",
          transform: IDENTITY_POSE,
          kind: "hull",
          points: [-1, 1].flatMap((x: number) =>
            [-1, 1].flatMap((y: number) =>
              [-1, 1].map((z: number): IAutoMovieVector3 => ({
                x: x * scale,
                y: y * scale,
                z: z * scale,
              })),
            ),
          ),
        },
      ];

      for (const shape of shapes) {
        const cast: AutoMovieGeometryPhysicalShapeRay.Cast = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(pose);
        const hit = cast({ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, 5 * scale);
        assert.ok(hit !== undefined, `${shape.kind} should hit`);
        assert.ok(Math.abs(hit.distance - 2 * scale) <= 1e-9 * scale);
        assert.ok(Math.abs(hit.normal.x + 1) <= 1e-9);

        const inside = cast({ x: 3 * scale, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, scale);
        assert.ok(inside !== undefined && inside.distance === 0);

        const missReach = cast({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, scale);
        assert.equal(missReach, undefined);
        const missSide = cast({ x: 0, y: 5 * scale, z: 0 }, { x: 1, y: 0, z: 0 }, 10 * scale);
        assert.equal(missSide, undefined);
      }
    }
  });

  test("prepareCylinder hits barrel and flat caps across arbitrary cylinder axes and misses outside", (): void => {
    const vertical: AutoMovieGeometryPhysicalShapeRay.Cast = AutoMovieGeometryPhysicalShapeRay.prepareCylinder({
      from: { x: 0, y: -2, z: 0 },
      to: { x: 0, y: 2, z: 0 },
      radius: 1,
    });
    const barrel = vertical({ x: -5, y: 0.5, z: 0 }, { x: 1, y: 0, z: 0 }, 10);
    assert.ok(barrel !== undefined);
    assert.ok(Math.abs(barrel.distance - 4) <= 1e-12);
    assert.ok(Math.abs(barrel.normal.x + 1) <= 1e-12);

    const cap = vertical({ x: 0.25, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, 10);
    assert.ok(cap !== undefined);
    assert.ok(Math.abs(cap.distance - 3) <= 1e-12);
    assert.ok(Math.abs(cap.normal.y - 1) <= 1e-12);

    assert.equal(vertical({ x: 2, y: 5, z: 0 }, { x: 0, y: -1, z: 0 }, 10), undefined);

    const oblique: AutoMovieGeometryPhysicalShapeRay.Cast = AutoMovieGeometryPhysicalShapeRay.prepareCylinder({
      from: { x: -3, y: -4, z: 0 },
      to: { x: 3, y: 4, z: 0 },
      radius: 2,
    });
    const obliqueHit = oblique({ x: 0, y: 0, z: 7 }, { x: 0, y: 0, z: -1 }, 10);
    assert.ok(obliqueHit !== undefined);
    assert.ok(Math.abs(obliqueHit.distance - 5) <= 1e-12);
    assert.ok(Math.abs(obliqueHit.normal.z - 1) <= 1e-12);
  });

  test("cast sphere-traces an analytic SDF across scales, inside starts and misses", (): void => {
    for (const radius of [0.05, 1, 50]) {
      const centre: IAutoMovieVector3 = { x: 4 * radius, y: 0, z: 0 };
      const sdf = (p: IAutoMovieVector3): { distance: number } => {
        const dx: number = p.x - centre.x;
        const dy: number = p.y - centre.y;
        const dz: number = p.z - centre.z;
        return { distance: Math.sqrt(dx * dx + dy * dy + dz * dz) - radius };
      };
      const hit = AutoMovieGeometryPhysicalShapeRay.cast(
        sdf,
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        10 * radius,
        1e-9 * radius,
      );
      assert.ok(hit !== undefined);
      assert.ok(Math.abs(hit.point.x - 3 * radius) <= 1e-6 * radius);
      assert.ok(Math.abs(hit.normal.x + 1) <= 1e-6);

      const inside = AutoMovieGeometryPhysicalShapeRay.cast(
        sdf,
        centre,
        { x: 0, y: 1, z: 0 },
        radius,
        1e-9 * radius,
      );
      assert.ok(inside !== undefined);
      assert.equal(inside.sample.distance, -radius);

      const miss = AutoMovieGeometryPhysicalShapeRay.cast(
        sdf,
        { x: 0, y: 3 * radius, z: 0 },
        { x: 1, y: 0, z: 0 },
        10 * radius,
        1e-6 * radius,
      );
      assert.equal(miss, undefined);
    }
  });

  test("prepareSurface reads outermost shapes, reports volumeless shapes, accepts empty and refuses all-degenerate bodies", (): void => {
    const empty: AutoMovieGeometryPhysicalShapeRay.ISurface = AutoMovieGeometryPhysicalShapeRay.prepareSurface([]);
    assert.deepEqual(empty.without, []);
    assert.equal(empty.read({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }), undefined);

    const flatHull: IAutoMoviePhysicalShape = {
      id: "flat",
      material: "solid",
      transform: IDENTITY_POSE,
      kind: "hull",
      points: [
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
      ],
    };
    const inner: IAutoMoviePhysicalShape = {
      id: "inner",
      material: "solid",
      transform: IDENTITY_POSE,
      kind: "sphere",
      radius: 1,
    };
    const outer: IAutoMoviePhysicalShape = {
      id: "outer",
      material: "solid",
      transform: { position: { x: 3, y: 0, z: 0 }, rotation: IDENTITY_POSE.rotation },
      kind: "box",
      halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    };

    const mixed: AutoMovieGeometryPhysicalShapeRay.ISurface = AutoMovieGeometryPhysicalShapeRay.prepareSurface([flatHull, inner, outer]);
    assert.equal(mixed.without.length, 1);
    assert.equal(mixed.without[0]!.shape, "flat");
    const hitX = mixed.read({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
    assert.ok(hitX !== undefined);
    assert.equal(hitX.shape, "outer");
    assert.ok(Math.abs(hitX.point.x - 3.5) <= 1e-12);
    const hitNegX = mixed.read({ x: 0, y: 0, z: 0 }, { x: -1, y: 0, z: 0 });
    assert.ok(hitNegX !== undefined);
    assert.equal(hitNegX.shape, "inner");
    assert.ok(Math.abs(hitNegX.point.x + 1) <= 1e-12);

    assert.throws(
      (): AutoMovieGeometryPhysicalShapeRay.ISurface => AutoMovieGeometryPhysicalShapeRay.prepareSurface([flatHull]),
      RangeError,
    );
  });
});

test("finds the outer surface when finite length squares disappear or overflow", () => {
  const failures: string[] = [];
  for (const size of [1e-200, 0.5, 1e200]) {
    const shapes: IAutoMoviePhysicalShape[] = [
      { id: "round", material: "a", transform: IDENTITY_POSE, kind: "sphere", radius: size },
      { id: "flat", material: "b", transform: IDENTITY_POSE, kind: "box",
        halfExtents: { x: size, y: size, z: size } },
      { id: "long", material: "c", transform: IDENTITY_POSE, kind: "capsule",
        radius: size, halfLength: size },
    ];
    for (const shape of shapes) {
      const surface = AutoMovieGeometryPhysicalShapeRay.prepareSurface([shape, { ...shape, id: "equal" }]);
      const cast = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(IDENTITY_POSE);
      for (const axis of ["x", "y", "z"] as const) {
        const vector = (value: number): IAutoMovieVector3 => ({
          x: axis === "x" ? value : 0,
          y: axis === "y" ? value : 0,
          z: axis === "z" ? value : 0,
        });
        const extent = shape.kind === "capsule" && axis === "y" ? 2 : 1;
        // Fewer than 32 elementary operations along an identity-frame axis.
        const close = (actual: number, expected: number): boolean =>
          Math.abs(actual - expected) <= ulps(4, 32);
        for (const sign of [-1, 1]) {
          const outer = surface.read(vector(0), vector(sign * size));
          const front = cast(vector(sign * 4 * size), vector(-sign), 4 * size);
          const miss = surface.read(vector(sign * 4 * size), vector(sign));
          const label = [size, shape.kind, axis, sign].join("/");
          if (outer === undefined || outer.shape !== shape.id ||
            !close(outer.distance / size, extent) ||
            !close(outer.point[axis] / size, sign * extent) ||
            !close(outer.normal[axis], sign)) failures.push(label + "/surface");
          if (front === undefined || !close(front.distance / size, 4 - extent) ||
            !close(front.point[axis] / size, sign * extent) ||
            !close(front.normal[axis], sign)) failures.push(label + "/cast");
          if (miss !== undefined) failures.push(label + "/miss");
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("keeps the same chord, tangent and miss on axial cylinders and balls", () => {
  const failures: string[] = [];
  for (const unit of [1e-310, 1e-200, 0.125, 1e200]) {
    const radius = 5 * unit;
    const cylinder = AutoMovieGeometryPhysicalShapeRay.prepareCylinder({
      from: { x: 0, y: -radius, z: 0 },
      to: { x: 0, y: radius, z: 0 },
      radius,
    });
    const ball = AutoMovieGeometryPhysicalShapeRay.prepare({
      kind: "sphere", radius, id: "orb", material: "solid", transform: IDENTITY_POSE,
    })(IDENTITY_POSE);
    for (const [name, cast] of [["ball", ball], ["cylinder", cylinder]] as const)
      for (const sign of [-1, 1])
        for (const [offset, half] of [[3, 4], [5, 0], [6, null]] as const) {
          const hit = cast(
            { x: 10 * unit, y: 0, z: sign * offset * unit },
            { x: -1, y: 0, z: 0 }, 20 * unit,
          );
          // Account for the input's own spacing below the normal range
          // and the arithmetic along the axis through the origin.
          const budget = ulps(10, 32) + 32 * Number.MIN_VALUE / unit;
          const matches = half === null ? hit === undefined :
            hit !== undefined && Math.abs(hit.distance / unit - (10 - half)) <= budget &&
            Math.abs(hit.normal.x - half / 5) <= budget &&
            Math.abs(hit.normal.z - sign * offset / 5) <= budget;
          if (!matches)
            failures.push([name, unit, sign, offset].join("/"));
        }
  }
  assert.deepEqual(failures, []);
});

test("prepares each hull once for a surface and retains casts through edits and undo", () => {
  const direction = { x: 1, y: 0, z: 0 };
  const start = { x: -3, y: 0, z: 0 };
  for (const n of [8, 16]) {
    let builds = 0;
    const points = Array.from({ length: n }, (_, i) => ({
      x: i & 1 ? 1 : -1, y: i & 2 ? 1 : -1, z: (i & 4 ? 1 : -1) * (i < 8 ? 1 : 0.5),
    }));
    const shape: IAutoMoviePhysicalShape = {
      id: "hull", material: "wood", transform: IDENTITY_POSE, kind: "hull", points,
      get hull() { ++builds; return AutoMovieGeometryPhysicalHullFaces.build(points); },
    };
    const retained = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(IDENTITY_POSE);
    for (const size of [1, 2, 1]) {
      for (const p of points) p.x = Math.sign(p.x) * size;
      builds = 0;
      const surface = AutoMovieGeometryPhysicalShapeRay.prepareSurface([shape]);
      const cast = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(IDENTITY_POSE);
      for (let j = 0; j < n; ++j) {
        assert.equal(surface.read(IDENTITY_POSE.position, direction)?.distance, size);
        assert.equal(retained(start, direction, 2)?.distance, 2);
        assert.equal(cast(start, direction, 3 - size)?.distance, 3 - size);
        assert.equal(cast(start, direction, 3 - size - Number.EPSILON), undefined);
        assert.equal(cast({ ...start, y: 1 + Number.EPSILON }, direction, 6), undefined);
      }
      assert.equal(builds, 2);
      for (let i = 0; i < n; ++i) AutoMovieGeometryPhysicalShapeRay.prepareSurface([shape]).read(IDENTITY_POSE.position, direction);
      assert.ok(builds >= n + 2);
    }
  }
});

test("retains the affine capsule of a prepared ray through a radius edit", () => {
  const a = { x: 0, y: -1, z: 0 }, b = { x: 0, y: 1, z: 0 };
  const radii = { x: 1, y: 1, z: 1 };
  const shape: IAutoMoviePhysicalShape = {
    kind: "hull", id: "cap", material: "wood", transform: IDENTITY_POSE,
    points: Array.from({ length: 8 }, (_, i) => ({ x: i & 1 ? 2 : -2, y: i & 2 ? 2 : -2, z: i & 4 ? 1 : -1 })),
    affineCapsule: { a, b, radii, excess: 3 },
  };
  const direction = { x: 1, y: 0, z: 0 };
  const start = { x: -3, y: 0, z: 0 };
  const retained = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(IDENTITY_POSE);
  for (radii.x of [1, 2, 1]) {
    const current = AutoMovieGeometryPhysicalShapeRay.prepare(shape)(IDENTITY_POSE);
    assert.equal(current(start, direction, 6)?.distance, 3 - radii.x);
    assert.equal(retained(start, direction, 6)?.distance, 2);
  }
});

test("bounds reads for a cylinder and a zero-tolerance field crossing at the origin", () => {
  const direction = { x: 1, y: 0, z: 0 };
  const start = { x: -1, y: 0, z: 0 };
  for (const n of [8, 16]) {
    let reads = 0;
    const cylinder = AutoMovieGeometryPhysicalShapeRay.prepareCylinder({
      from: { x: 1, y: -1, z: 0 }, to: { x: 1, y: 1, z: 0 }, get radius() { ++reads; return 1; },
    });
    for (let i = 0; i < n; ++i) {
      assert.equal(cylinder(start, direction, 1)?.distance, 1);
      assert.equal(cylinder(start, direction, 1 - Number.EPSILON), undefined);
    }
    assert.equal(reads, 1);
    reads = 0;
    const field = ({ x }: IAutoMovieVector3) => { ++reads; return { distance: -x }; };
    for (let i = 0; i < n; ++i) {
      const hit = AutoMovieGeometryPhysicalShapeRay.cast(field, start, direction, 1, 0);
      assert.ok(hit && hit.point.x === 0 && hit.normal.x === -1);
      assert.equal(AutoMovieGeometryPhysicalShapeRay.cast(field, start, direction, 1 - Number.EPSILON, 0), undefined);
    }
    assert.equal(reads, 9 * n);
  }
});
