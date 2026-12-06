import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedPhysicalGeometryShape } from "./IPreparedPhysicalGeometryShape";
import { createNativePhysicalGeometryQueries } from "./createNativePhysicalGeometryQueries";
import { preparePhysicalGeometryProjection } from "./preparePhysicalGeometryProjection";
import { preparePhysicalGeometryShape } from "./preparePhysicalGeometryShape";

type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;

describe("preparePhysicalGeometryProjection", () => {
  const ball: IAutoMoviePhysicalShapeSphere = {
    kind: "sphere",
    id: "ball",
    radius: 0.25,
    material: "rubber",
    transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const collider: Omit<Collider, "pose"> = { body: "toy", bone: "root", shape: ball };
  const pose: IAutoMovieRigidTransform = { position: { x: 4, y: 1, z: -1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const point: IAutoMovieVector3 = { x: 6, y: 1.5, z: -1 };

  test("projects through the bound shape onto the sphere facing the point", () => {
    const geometry: Queries = createNativePhysicalGeometryQueries();
    const shape: IPreparedPhysicalGeometryShape = preparePhysicalGeometryShape(geometry, collider);
    const project = preparePhysicalGeometryProjection(geometry, shape);
    // Centre (4, 1.5, -1) plus the radius toward +x.
    assert.deepEqual(project(pose, point), { x: 4.25, y: 1.5, z: -1 });
  });

  test("calls a method replaced after binding with its receiver", () => {
    const geometry: Queries = createNativePhysicalGeometryQueries();
    const project = preparePhysicalGeometryProjection(geometry, preparePhysicalGeometryShape(geometry, collider));
    let receiver: Queries | undefined;
    geometry.project = function (this: Queries, posed: Collider, target: IAutoMovieVector3): IAutoMovieVector3 {
      receiver = this;
      return { ...target, y: posed.pose.position.y };
    };
    assert.deepEqual(project(pose, point), { x: 6, y: 1, z: -1 });
    assert.equal(receiver, geometry);
  });

  test("delegates a shape without bound geometry", () => {
    const seen: [Collider, IAutoMovieVector3][] = [];
    const geometry: Queries = createNativePhysicalGeometryQueries();
    geometry.project = (posed: Collider, target: IAutoMovieVector3): IAutoMovieVector3 => {
      seen.push([posed, target]);
      return target;
    };
    const project = preparePhysicalGeometryProjection(geometry, { collider });
    assert.equal(project(pose, point), point);
    assert.deepEqual(seen, [[{ ...collider, pose }, point]]);
  });
});
