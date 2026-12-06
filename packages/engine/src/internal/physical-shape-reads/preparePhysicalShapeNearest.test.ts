import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalShapeNearest } from "./preparePhysicalShapeNearest";

const H = Math.SQRT1_2;
const ORIGIN: IAutoMovieRigidTransform = pose(point());
const TURN_X: IAutoMovieQuaternion = { x: H, y: 0, z: 0, w: H };
const TURN_Y: IAutoMovieQuaternion = { x: 0, y: H, z: 0, w: H };
const TURN_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: H, w: H };

describe("preparePhysicalShapeNearest", () => {
  it("places an unequal taper against each shape's analytic surface", () => {
    const start = point(-0.5, 0.3);
    const end = point(0.5, 0.3);
    const taper: readonly [number, number] = [0.1, 0];
    const half = 0.05;
    // The tapered segment's nearest radius along a line 0.3 above the shape.
    const round = 0.3 * Math.sqrt(0.99) - 0.1 + 0.05 - half;
    const flat = 0.25 * Math.sqrt(0.99) - 0.1 + 0.045;
    const cases: readonly [IAutoMoviePhysicalShape, number, number][] = [
      [sphere(half), round, 0.21],
      [capsule(half, 0.2, { ...ORIGIN, rotation: TURN_X }), round, 0.21],
      [box(point(half, half, half)), flat, 0.21],
      [hull(point(half, half, half)), flat, 0.21],
    ];
    for (const [shape, distance, constant] of cases) {
      const result = preparePhysicalShapeNearest(shape, taper)(ORIGIN, start, end);
      close(result.distance, distance, 1e-10);
      if (shape.kind === "sphere") close(result.at.x, -0.03 / Math.sqrt(0.99), 1e-8);
      close(preparePhysicalShapeNearest(shape)(ORIGIN, start, end).distance, 0.3 - half);
      close(
        preparePhysicalShapeNearest(shape, [0.04, 0.04])(ORIGIN, start, end).distance,
        constant,
      );
    }
  });

  it("keeps ordered witnesses for a flat parallel segment", () => {
    const nearest = preparePhysicalShapeNearest(box(point(1, 1, 1)));
    const a = point(1.25, -0.5);
    const b = point(1.25, 0.5);
    const forward = nearest(ORIGIN, a, b);
    const reverse = nearest(ORIGIN, b, a);
    close(forward.distance, 0.25);
    close(reverse.distance, 0.25);
    vector(forward.at, a);
    vector(reverse.at, b);
    vector(forward.point, point(1, -0.5));
    vector(reverse.point, point(1, 0.5));
    vector(forward.normal, point(1));
  });

  it("switches from the face to the edge without moving the segment endpoint", () => {
    const nearest = preparePhysicalShapeNearest(box(point(1, 1, 1), pose(point(0.125))));
    const turned: IAutoMovieRigidTransform = {
      position: point(3, 4, 5),
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    };
    const faceX = 1.875;
    const offset = 1 / 1024;
    const faceStart = point(faceX + offset, 2.75, 5);
    const onFace = nearest(turned, faceStart, point(faceStart.x, 1.75, 5));
    close(onFace.distance, 0.25);
    vector(onFace.at, faceStart);
    vector(onFace.point, point(faceStart.x, 3, 5));
    vector(onFace.normal, point(0, -1));
    const edgeStart = point(faceX - offset, 2.75, 5);
    const onEdge = nearest(turned, edgeStart, point(edgeStart.x, 1.75, 5));
    const gap = Math.hypot(offset, 0.25);
    close(onEdge.distance, gap);
    vector(onEdge.at, edgeStart);
    vector(onEdge.point, point(faceX, 3, 5));
    vector(onEdge.normal, point(-offset / gap, -0.25 / gap));
  });

  it("finds the interior minimum of an oblique segment at a box edge or corner", () => {
    const nearest = preparePhysicalShapeNearest(box(point(1, 1, 1)));
    for (const z of [0, 1.25]) {
      const result = nearest(ORIGIN, point(2, 1.25, z), point(1.25, 2, z));
      close(result.distance, Math.hypot(0.625, 0.625, Math.max(0, z - 1)));
      vector(result.at, point(1.625, 1.625, z));
      vector(result.point, point(1, 1, Math.min(1, z)));
    }
  });

  it("finds the deepest point of a diagonal crossing", () => {
    const result = preparePhysicalShapeNearest(box(point(1, 1, 1)))(
      ORIGIN,
      point(1.5, -0.75, 0.375),
      point(-1.5, 0.75, -0.375),
    );
    close(result.distance, -1);
    vector(result.at, point());
  });

  it("uses the first endpoint when distinct face distances round to a tie", () => {
    const nearest = preparePhysicalShapeNearest(box(point(Number.EPSILON / 2, 1, 1)));
    const farther = point(1 + 3 * Number.EPSILON, -0.25);
    const closer = point(1 + 2 * Number.EPSILON, 0.25);
    assert.deepEqual(nearest(ORIGIN, farther, closer).at, farther);
    assert.deepEqual(nearest(ORIGIN, closer, farther).at, closer);
  });

  it("moves the witness to the wider end when tapered along a flat face", () => {
    const end = point(1.25, 0.5);
    const result = preparePhysicalShapeNearest(box(point(1, 1, 1)), [0, 0.375])(
      ORIGIN,
      point(1.25, -0.5),
      end,
    );
    close(result.distance, -0.125);
    vector(result.at, end);
    vector(result.point, point(1, 0.5));
    vector(result.normal, point(1));
  });

  it("projects a probe just outside an authored surface point through both rotations", () => {
    const local = { position: point(1, 2, 3), rotation: TURN_Z };
    const parent = { position: point(3, 4, 5), rotation: TURN_Y };
    const cases: readonly [IAutoMoviePhysicalShape, IAutoMovieVector3, IAutoMovieVector3][] = [
      [sphere(3, local), point(6, 9, 4), point(8, 7, 6)],
      [capsule(3, 4, local), point(6, 9, 4), point(8, 7, 10)],
      [box(point(2, 3, 4), local), point(6, 8, 4), point(10, 8, 7)],
    ];
    for (const [shape, axial, diagonal] of cases) {
      const nearest = preparePhysicalShapeNearest(shape);
      for (const [surface, normal] of [
        [axial, point(0, 1)],
        [diagonal, point(2 / 3, 1 / 3, 2 / 3)],
      ] as const) {
        const probe = point(
          surface.x + 0.01 * normal.x,
          surface.y + 0.01 * normal.y,
          surface.z + 0.01 * normal.z,
        );
        const projected = nearest(parent, probe, probe);
        close(projected.distance, 0.01);
        vector(projected.point, surface);
      }
    }
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function pose(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sphere(radius: number, transform = ORIGIN): IAutoMoviePhysicalShapeSphere {
  return { kind: "sphere", id: "sphere", material: "solid", radius, transform };
}

function box(halfExtents: IAutoMovieVector3, transform = ORIGIN): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "box", material: "solid", halfExtents, transform };
}

function capsule(
  radius: number,
  halfLength: number,
  transform = ORIGIN,
): IAutoMoviePhysicalShapeCapsule {
  return { kind: "capsule", id: "capsule", material: "solid", radius, halfLength, transform };
}

function hull(half: IAutoMovieVector3, transform = ORIGIN): IAutoMoviePhysicalShapeHull {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-half.x, half.x])
    for (const y of [-half.y, half.y]) for (const z of [-half.z, half.z]) points.push(point(x, y, z));
  return { kind: "hull", id: "hull", material: "solid", points, transform };
}

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-12): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}
