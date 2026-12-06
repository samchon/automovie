import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryMinimumY } from "./preparePhysicalGeometryMinimumY";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

describe("preparePhysicalGeometryMinimumY", () => {
  const ball: IAutoMoviePhysicalShapeSphere = {
    kind: "sphere",
    id: "ball",
    radius: 0.25,
    material: "rubber",
    transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const shape: Omit<Collider, "pose"> = { body: "toy", bone: "root", shape: ball };
  const pose = (y: number): IAutoMovieRigidTransform => ({
    position: { x: 4, y, z: -1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });

  test("reads the stock floor from the live pose", () => {
    const read = preparePhysicalGeometryMinimumY(createNativePhysicalGeometryQueries(), shape);
    // Pose 1 plus local 0.5 less the radius 0.25.
    assert.equal(read(pose(1)), 1.25);
    assert.equal(read(pose(-2)), -1.75);
  });

  test("calls a method replaced after binding with its receiver and the posed shape", () => {
    const geometry: Queries = createNativePhysicalGeometryQueries();
    const read = preparePhysicalGeometryMinimumY(geometry, shape);
    const calls: { receiver: Queries; collider: Collider }[] = [];
    geometry.minimumY = function (this: Queries, collider: Collider): number {
      calls.push({ receiver: this, collider });
      return 7;
    };
    assert.equal(read(pose(1)), 7);
    assert.equal(calls[0]!.receiver, geometry);
    assert.deepEqual(calls[0]!.collider, { ...shape, pose: pose(1) });
  });

  test("delegates every read of a foreign provider", () => {
    const seen: Collider[] = [];
    const foreign: Queries = {
      ...createNativePhysicalGeometryQueries(),
      minimumY: (collider: Collider): number => {
        seen.push(collider);
        return -3;
      },
    };
    const read = preparePhysicalGeometryMinimumY(foreign, shape);
    assert.equal(seen.length, 0);
    assert.equal(read(pose(0)), -3);
    assert.deepEqual(seen, [{ ...shape, pose: pose(0) }]);
  });
});
