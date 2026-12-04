import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_physics_capsule_box_distance(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const identity: IAutoMovieRigidTransform = {
    position: origin,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const box: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "box",
    material: "solid",
    transform: { ...identity, position: { x: 0.125, y: 0, z: 0 } },
    halfExtents: { x: 1, y: 1, z: 1 },
  };
  const capsule: IAutoMoviePhysicalShape = {
    kind: "capsule",
    id: "capsule",
    material: "solid",
    transform: identity,
    radius: 0.25,
    halfLength: 0.5,
  };
  const boxPose: IAutoMovieRigidTransform = {
    position: { x: 3, y: 4, z: 5 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  const radius: number = capsule.radius;
  const readPair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    capsule,
    box,
  );
  const reversePair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    box,
    capsule,
  );
  const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(box);
  const distance =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(box)(boxPose);
  const xNormal: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const yNormal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const edgeSwitch: number = 1 / 1024;
  const edgeSwitchDistance: number = Math.hypot(edgeSwitch, 0.25);
  const cases: readonly IAxisCase[] = [
    ...[1.125, 1.25, 1.5].map(
      (y): IAxisCase => ({
        name: `face at ${y}`,
        start: { x: 1 - edgeSwitch, y, z: 0.5 },
        point: { x: 1 - edgeSwitch, y: 1, z: 0.5 },
        normal: yNormal,
        gap: y - 1,
      }),
    ),
    {
      name: "across the face boundary",
      start: { x: 1 + edgeSwitch, y: 1.25, z: 0.5 },
      point: { x: 1, y: 1, z: 0.5 },
      normal: {
        x: edgeSwitch / edgeSwitchDistance,
        y: 0.25 / edgeSwitchDistance,
        z: 0,
      },
      gap: edgeSwitchDistance,
    },
    {
      name: "edge at the axis endpoint",
      start: { x: 1.1875, y: 1.25, z: 0.5 },
      point: { x: 1, y: 1, z: 0.5 },
      normal: { x: 0.6, y: 0.8, z: 0 },
      gap: 0.3125,
    },
    {
      name: "corner at the axis endpoint",
      start: { x: 1.125, y: 1.25, z: 1.25 },
      point: { x: 1, y: 1, z: 1 },
      normal: { x: 1 / 3, y: 2 / 3, z: 2 / 3 },
      gap: 0.375,
    },
    {
      name: "parallel face",
      start: { x: 1.25, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: 0.25,
      tied: true,
    },
    {
      name: "parallel edge",
      start: { x: 1.1875, y: -0.5, z: 1.25 },
      point: { x: 1, y: -0.5, z: 1 },
      normal: { x: 0.6, y: 0, z: 0.8 },
      gap: 0.3125,
      tied: true,
    },
    {
      name: "surface axis",
      start: { x: 1, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: 0,
      tied: true,
    },
    {
      name: "interior axis with tied face depths",
      start: { x: 0.5, y: -0.5, z: 0 },
      point: { x: 1, y: -0.5, z: 0 },
      normal: xNormal,
      gap: -0.5,
      tied: true,
    },
  ];
  const tolerance: number = PhysicalTolerance.ACCUMULATED;
  for (const scenario of [...cases, ...cases.slice().reverse()]) {
    const { name, start, point, normal, gap, tied } = scenario;
    const end: IAutoMovieVector3 = { ...start, y: start.y + 1 };
    const pose: IAutoMovieRigidTransform = {
      position: world({ ...start, y: start.y + 0.5 }),
      rotation: boxPose.rotation,
    };
    const a: IAutoMovieVector3 = world(start);
    const b: IAutoMovieVector3 = world(end);
    const expected: number = gap - radius;
    const forward: number = readPair(pose, boxPose);
    const reverse: number = reversePair(boxPose, pose);
    assert.ok(
      nclose(forward, expected, tolerance) &&
    nclose(reverse, expected, tolerance) &&
    Math.sign(forward) === Math.sign(expected) &&
    Math.sign(reverse) === Math.sign(expected),
      `${name}: signed pair distance in both orders (${forward}, ${reverse})`,
    );
    const direct = nearest(boxPose, a, b);
    const flipped = nearest(boxPose, b, a);
    const surface: IAutoMovieVector3 = world(point);
    const flippedSurface: IAutoMovieVector3 = tied
      ? world({ ...point, y: end.y })
      : surface;
    const outward: IAutoMovieVector3 = {
      x: -normal.x,
      y: -normal.y,
      z: normal.z,
    };
    assert.ok(
      nclose(distance(a, b), gap, tolerance) &&
    nclose(distance(b, a), gap, tolerance) &&
    nclose(direct.distance, gap, tolerance) &&
    nclose(flipped.distance, gap, tolerance) &&
    vclose(direct.at, a, tolerance) &&
    vclose(flipped.at, tied ? b : a, tolerance) &&
    vclose(direct.point, surface, tolerance) &&
    vclose(flipped.point, flippedSurface, tolerance) &&
    vclose(direct.normal, outward, tolerance) &&
    vclose(flipped.normal, outward, tolerance),
      `${name}: scalar distance and ordered surface witnesses`,
    );
  }

  const axisPoint: IAutoMovieVector3 = world({ x: 1.25, y: 0, z: 0 });
  const collapsed = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    { ...capsule, halfLength: 0 },
    box,
  );
  const pointPose: IAutoMovieRigidTransform = {
    ...identity,
    position: axisPoint,
  };
  const pointRead = nearest(boxPose, axisPoint, axisPoint);
  assert.ok(
    collapsed(pointPose, boxPose) === 0 &&
    nclose(pointRead.distance, radius, tolerance) &&
    vclose(pointRead.at, axisPoint, tolerance) &&
    vclose(pointRead.point, world(xNormal), tolerance) &&
    vclose(pointRead.normal, { x: -1, y: 0, z: 0 }, tolerance),
    "a zero-length capsule touches the box at its radius",
  );

  const crossing = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    { ...capsule, halfLength: 1.5 },
    box,
  );
  const crossingPose: IAutoMovieRigidTransform = {
    position: world({ x: 0.5, y: 0, z: 0 }),
    rotation: boxPose.rotation,
  };
  const crossingRead = nearest(
    boxPose,
    world({ x: 0.5, y: -1.5, z: 0 }),
    world({ x: 0.5, y: 1.5, z: 0 }),
  );
  assert.ok(
    nclose(crossing(crossingPose, boxPose), -0.75, tolerance) &&
    nclose(crossingRead.distance, -0.5, tolerance) &&
    Math.abs(crossingRead.at.y - 4) <= 0.5 + tolerance &&
    vclose(crossingRead.point, { ...crossingRead.at, x: 1.875 }, tolerance) &&
    vclose(crossingRead.normal, { x: -1, y: 0, z: 0 }, tolerance),
    "a crossing keeps the deepest signed point on the original axis",
  );

  const thinFace = AutoMovieEnginePhysics.preparePhysicalShapeNearest({
    ...box,
    transform: identity,
    halfExtents: { x: Number.EPSILON / 2, y: 1, z: 1 },
  });
  const farther: IAutoMovieVector3 = {
    x: 1 + 3 * Number.EPSILON,
    y: -0.25,
    z: 0,
  };
  const closer: IAutoMovieVector3 = {
    x: 1 + 2 * Number.EPSILON,
    y: 0.25,
    z: 0,
  };
  assert.ok(
    vclose(thinFace(identity, farther, closer).at, farther, tolerance) &&
    vclose(thinFace(identity, closer, farther).at, closer, tolerance),
    "adjacent X coordinates round to the same face gap and keep the first end",
  );

  const obliqueA: IAutoMovieVector3 = world({ x: 2, y: 1.25, z: 0 });
  const obliqueB: IAutoMovieVector3 = world({ x: 1.25, y: 2, z: 0 });
  const edgeRead = nearest(boxPose, obliqueA, obliqueB);
  const diagonal: number = Math.SQRT1_2;
  assert.ok(
    nclose(edgeRead.distance, 0.625 * Math.SQRT2, tolerance) &&
    vclose(edgeRead.at, world({ x: 1.625, y: 1.625, z: 0 }), PhysicalTolerance.CONVERGED) &&
    vclose(edgeRead.point, world({ x: 1, y: 1, z: 0 }), tolerance) &&
    vclose(edgeRead.normal, { x: -diagonal, y: -diagonal, z: 0 }, PhysicalTolerance.CONVERGED),
    "an oblique segment reaches its minimum in front of the edge midpoint",
  );

  const corner = nearest(
    boxPose,
    world({ x: 2, y: 1.25, z: 1.25 }),
    world({ x: 1.25, y: 2, z: 1.25 }),
  );
  assert.ok(
    nclose(corner.distance, Math.hypot(0.625, 0.625, 0.25), tolerance) &&
    vclose(corner.at, world({ x: 1.625, y: 1.625, z: 1.25 }), tolerance) &&
    vclose(corner.point, world({ x: 1, y: 1, z: 1 }), tolerance),
    "a corner minimum remains the closest point in the interior of the segment",
  );

  const through = nearest(
    boxPose,
    world({ x: 1.5, y: -0.75, z: 0.375 }),
    world({ x: -1.5, y: 0.75, z: -0.375 }),
  );
  assert.ok(
    nclose(through.distance, -1, tolerance) &&
    vclose(through.at, world(origin), tolerance),
    "the deepest point of a diagonal crossing is the centre",
  );

  const taper: readonly [number, number] = [0, 0.375];
  const taperA: IAutoMovieVector3 = world({ x: 1.25, y: -0.5, z: 0 });
  const taperB: IAutoMovieVector3 = world({ x: 1.25, y: 0.5, z: 0 });
  const tapered = AutoMovieEnginePhysics.preparePhysicalShapeNearest(
    box,
    taper,
  );
  const wideEnd = tapered(boxPose, taperA, taperB);
  assert.ok(
    nclose(distance(taperA, taperB, taper), -0.125, tolerance) &&
    nclose(wideEnd.distance, -0.125, tolerance) &&
    vclose(wideEnd.at, taperB, tolerance) &&
    vclose(wideEnd.point, world({ x: 1, y: 0.5, z: 0 }), tolerance) &&
    vclose(wideEnd.normal, { x: -1, y: 0, z: 0 }, tolerance),
    "unequal radii move a flat face minimum to the wider end",
  );

  function world({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: 2.875 - x, y: 4 - y, z: 5 + z };
  }
}

interface IAxisCase {
  name: string;
  start: IAutoMovieVector3;
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  gap: number;
  tied?: boolean;
}
