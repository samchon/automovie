import type { IAutoMovieConicArc, IAutoMovieConicArcField, IAutoMovieConicFieldJet } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { finish } from "./finish";

test("copies the point, the three tangent orders and the ray's radial reading", (): void => {
  const geometry: IAutoMovieConicArcField.IGeometry<IAutoMovieConicFieldJet.IJet> = {
    point: [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]],
    tangent: [[0.6, 1, 2, 3, 4, 5], [0.8, 6, 7, 8, 9, 10]],
  };
  const ray: IAutoMovieConicArc.IRay = {
    point: [1, 7], tangent: [0.6, 0.8], radial: [5, 6, 7], logCurvature: -2,
    native: 0.25, clock: null, position: "interior", reverse: false,
  };
  const read: IAutoMovieConicArcField.IReading | IAutoMovieConicArcField.IFailure = finish(geometry, ray);
  assert.deepEqual(read, {
    success: true,
    point: [[1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12]],
    tangent: [[0.6, 1, 2], [0.8, 6, 7]],
    radial: [5, 6, 7],
    logCurvature: -2,
  });
  if (!read.success) return;
  // Fresh arrays: mutating the reading leaves the inputs unchanged.
  assert.notEqual(read.point[0], geometry.point[0]);
  assert.notEqual(read.radial, ray.radial);
});
