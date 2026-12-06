import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rockerHeight } from "./rockerHeight";

const pitch: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const yaw: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

describe("rockerHeight", (): void => {
  // A toe 0.15 m ahead of and 0.06 m below the rocker axis; a heel behind it.
  const toe: IAutoMovieVector3 = { x: 0, y: -0.06, z: 0.15 };
  const heel: IAutoMovieVector3 = { x: 0, y: -0.06, z: -0.05 };
  const entry: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(yaw(30), pitch(10));
  const rolled = (point: IAutoMovieVector3, angle: number): number =>
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(entry, pitch(angle)),
      point,
    ).y;

  test("reads the sole point's height after rolling the entry by an angle about the rocker", (): void => {
    for (const point of [toe, heel]) {
      const rocker = rockerHeight(entry, point);
      for (const angle of [0, -20, 15, 40])
        assert.ok(Math.abs(rocker.at(angle) - rolled(point, angle)) < 1e-12, `${angle}`);
    }
  });

  test("inverts a height to the angle that reaches it, on either side of the rocker", (): void => {
    for (const point of [toe, heel]) {
      const rocker = rockerHeight(entry, point);
      for (const angle of [0, -20, 15])
        assert.ok(Math.abs(rocker.angle(rocker.at(angle)) - angle) < 1e-9, `${angle}`);
    }
  });
});
