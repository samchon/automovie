import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFootRoll } from "./humanFootRoll";

const roll: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
const yaw: (deg: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

describe("humanFootRoll", (): void => {
  test("reads back a roll about the forward axis by the lateral axis' rise", (): void => {
    for (const degrees of [0, 15, -40, 89])
      assert.ok(Math.abs(humanFootRoll(roll(degrees)) - degrees) < 1e-9, `${degrees}`);
  });

  test("reads no roll from a heading alone", (): void => {
    assert.ok(Math.abs(humanFootRoll(yaw(70))) < 1e-12);
  });

  test("stays within a quarter turn", (): void => {
    assert.ok(Math.abs(humanFootRoll(roll(120)) - 60) < 1e-9);
  });
});
