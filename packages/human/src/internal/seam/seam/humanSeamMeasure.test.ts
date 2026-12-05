import type { IAutoMovieHumanSeam, IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamMeasure } from "./humanSeamMeasure";

describe("humanSeamMeasure", () => {
  const plane: IAutoMovieHumanSeam.ISurfaceJet = {
    point: [0, 0, 0],
    along: [1, 0, 0],
    alongSecond: [0, 0, 0],
    across: [0, 1, 0],
    acrossSecond: [0, 0, 0],
    twist: [0, 0, 0],
  };

  test("reads no gap, angle or curvature jump between a jet and itself", () => {
    assert.deepEqual(humanSeamMeasure(plane, plane), { gap: 0, angle: 0, curvature: 0 });
  });

  test("reads the gap, the normals' angle and the jump of normal curvature across the seam", () => {
    const theta: number = 0.3;
    const neighbour: IAutoMovieHumanSeam.ISurfaceJet = {
      ...plane,
      point: [0, 3, 4],
      across: [0, Math.cos(theta), Math.sin(theta)],
      acrossSecond: [0, 0, -0.5],
    };
    // The neighbour's normal is (0, -sin, cos), so its cross curvature is -0.5 cos(theta) against the plane's 0.
    const reading: IAutoMovieHumanSeamConstruction.IMeasure = humanSeamMeasure(plane, neighbour);
    assert.equal(reading.gap, 5);
    assert.ok(Math.abs(reading.angle - theta) < 1e-15);
    assert.ok(Math.abs(reading.curvature - 0.5 * Math.cos(theta)) < 1e-15);
  });

  test("reads the normal curvature square to the seam, whatever the cross parameter's shear", () => {
    // z = (kx x^2 + ky y^2) / 2 charted by x = s + t, y = t: the curvature square to the seam (along x) is ky.
    const kx: number = 0.2;
    const ky: number = 0.7;
    const sheared: IAutoMovieHumanSeam.ISurfaceJet = {
      point: [0, 0, 0],
      along: [1, 0, 0],
      alongSecond: [0, 0, kx],
      across: [1, 1, 0],
      acrossSecond: [0, 0, kx + ky],
      twist: [0, 0, kx],
    };
    assert.ok(Math.abs(humanSeamMeasure(plane, sheared).curvature - ky) < 1e-15);
  });
});
