import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reflectMeasure } from "./reflectMeasure";

function mirror({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: -x, y, z };
}

test("the image of a transform carries the image of a point to the image of its result", () => {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0.4, y: 1.1, z: -0.3 },
    rotation: Q.multiply(Q.prepareAxisAngle({ x: 0.6, y: 0.8, z: 0 })(50), Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-20)),
  };
  const image = reflectMeasure("transform", frame) as IAutoMovieRigidTransform;
  for (const point of [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0.2, y: -0.7, z: 0.5 }]) {
    const expected: IAutoMovieVector3 = mirror(Rigid.preparePoint(frame)(point));
    assert.ok(V.distance(Rigid.preparePoint(image)(mirror(point)), expected) < 1e-12);
  }
});

test("a spin reflects as the velocities it gives", () => {
  const spin: IAutoMovieVector3 = { x: 0.3, y: 2, z: -1 }, arm: IAutoMovieVector3 = { x: 0.5, y: 0.1, z: 0.2 };
  const image = reflectMeasure("axial", spin) as IAutoMovieVector3;
  assert.ok(V.distance(V.cross(image, mirror(arm)), mirror(V.cross(spin, arm))) < 1e-12);
});
