import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_physics_physical_shape_distance_preparation(): void {
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0, y: 2, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const capsule: IAutoMoviePhysicalShape = {
    kind: "capsule",
    id: "capsule",
    material: "solid",
    transform: {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    halfLength: 1,
    radius: 0.25,
  };
  const read: AutoMovieEnginePhysics.ISegmentDistance =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(capsule)(pose);
  pose.position.y = 20;
  const above: IAutoMovieVector3 = { x: 0, y: 4, z: 0 };
  const beside: IAutoMovieVector3 = { x: 1, y: 2.5, z: 0 };
  const center: IAutoMovieVector3 = { x: 0, y: 2.5, z: 0 };
  assert.ok(read(above, above) === 0.25, "capsule axis is fixed before first read");
  assert.ok(
    read(beside, beside, [0.125, 0.125]) === 0.625,
    "constant taper uses the fixed inverse frame",
  );
  assert.ok(
    read(center, center) === -0.25 && read(above, above) === 0.25,
    "future and past reads use the same geometry",
  );

  const points: IAutoMovieVector3[] = [-0.5, 0.5].flatMap((x) =>
    [-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z) => ({ x, y, z }))),
  );
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: pose.rotation,
  };
  let pointReads: number = 0;
  const raw: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: "cube",
    material: "solid",
    transform: identity,
    get points(): IAutoMovieVector3[] {
      ++pointReads;
      return points;
    },
  };
  const start: IAutoMovieVector3 = { x: -0.25, y: 0.75, z: 0 };
  const end: IAutoMovieVector3 = { x: 0.25, y: 0.75, z: 0 };
  const taper: readonly [number, number] = [0, 0.125];
  const cubeAt = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    raw,
  );
  assert.ok(pointReads === 1, "preparation admits the raw cube once before placement");
  const cube = cubeAt(identity);
  const raised = cubeAt({
    position: { x: 0, y: 0.125, z: 0 },
    rotation: identity.rotation,
  });
  assert.ok(
    cube(start, end, taper) === 0.125 &&
    cube(end, start) === 0.25 &&
    cube(identity.position, identity.position) === -0.5 &&
    raised(start, end) === 0.125 &&
    pointReads === 1,
    "placements and segment queries reuse the admitted cube",
  );

  let planeReads: number = 0;
  const unpacked: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: "unpacked-cube",
    material: "solid",
    transform: identity,
    points,
    hull: {
      ...AutoMovieEnginePhysicalHullFaces.build(points),
      get flat(): undefined {
        ++planeReads;
        return undefined;
      },
    },
  };
  const unpackedAt =
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(unpacked);
  assert.ok(planeReads === 1, "preparation reads the packed-plane field once");
  const unpackedRead = unpackedAt(identity);
  const left: IAutoMovieVector3 = { x: -0.75, y: 0, z: 0 };
  const right: IAutoMovieVector3 = { x: 0.75, y: 0, z: 0 };
  assert.ok(
    unpackedRead(start, end, taper) === 0.125 &&
    unpackedRead(left, right) === -0.5 &&
    unpackedRead(identity.position, identity.position) === -0.5 &&
    unpackedRead(end, start) === 0.25 &&
    unpackedRead(right, left) === -0.5 &&
    unpackedRead(start, end, taper) === 0.125 &&
    planeReads === 1,
    "shuffled prepared queries share the packed cube",
  );

  const sphere: IAutoMoviePhysicalShape = {
    kind: "sphere",
    id: "unit-sphere",
    material: "solid",
    transform: identity,
    radius: 1,
  };
  const spherePair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    sphere,
    { ...sphere, id: "other-unit-sphere" },
  );
  const wide: number = spherePair(identity, {
    position: { x: 1e200, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  const sphereBox = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    sphere,
    {
      kind: "box",
      id: "unit-box",
      material: "solid",
      transform: identity,
      halfExtents: { x: 1, y: 1, z: 1 },
    },
  );
  const alongX = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  const separated: number = sphereBox(identity, alongX(4), 0.5);
  const touching: number = sphereBox(identity, alongX(2), separated);
  const shallow: number = spherePair(identity, alongX(1.75), touching);
  const deep: number = sphereBox(identity, alongX(0.75), shallow);
  const kept: number = spherePair(identity, alongX(1.75), deep);
  assert.deepEqual(
    [0.5, 0, -0.25, -1.25, -1.25],
    [separated, touching, shallow, deep, kept],
    "the minimum includes touching and keeps the deeper signed distance",
  );

  let tinyXReads: number = 0;
  const tinyBox: IAutoMoviePhysicalShape = {
    kind: "box",
    id: "tiny-box",
    material: "solid",
    transform: identity,
    halfExtents: {
      get x(): number {
        ++tinyXReads;
        return 1e-200;
      },
      y: 1e-200,
      z: 1e-200,
    },
  };
  const tinySphere: IAutoMoviePhysicalShape = {
    ...sphere,
    id: "tiny-sphere",
    radius: 1e-200,
  };
  const tinyPair = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
    tinyBox,
    tinySphere,
  );
  assert.ok(tinyXReads <= 9, "box preparation shares the signed corners");
  const tiny: number = tinyPair(identity, {
    position: { x: 3e-200, y: 0, z: 0 },
    rotation: identity.rotation,
  });
  assert.ok(
    Math.abs(wide - 1e200) <= 1e185 && tiny >= 0.999e-200 && tiny <= 1.001e-200,
    `extreme pair gaps stay in range (wide ${wide} m, tiny ${tiny} m)`,
  );
}
