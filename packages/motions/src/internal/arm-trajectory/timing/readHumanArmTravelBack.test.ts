import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { readHumanArmTravelBack } from "./readHumanArmTravelBack";

const AT: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function frame(rotation: IAutoMovieQuaternion) {
  return { parent: { rotation, position: AT } };
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12);
}

describe("readHumanArmTravelBack", () => {
  const from = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 2, z: 0.5 })(40);
  const to = AutoMovieCoreQuaternion.prepareAxisAngle({ x: -0.3, y: 1, z: 1 })(-75);

  test("carries a direction read in the later base onto the same base-local direction in the earlier one", () => {
    const local: IAutoMovieVector3 = { x: 0.2, y: -0.7, z: 0.4 };
    const back = readHumanArmTravelBack(frame(from), frame(to));
    near(
      AutoMovieCoreQuaternion.rotateVector(back, AutoMovieCoreQuaternion.rotateVector(to, local)),
      AutoMovieCoreQuaternion.rotateVector(from, local),
    );
  });

  test("turns nothing between equal bases", () => {
    const back = readHumanArmTravelBack(frame(from), frame(from));
    near(AutoMovieCoreQuaternion.rotateVector(back, { x: 1, y: 2, z: 3 }), { x: 1, y: 2, z: 3 });
  });
});
