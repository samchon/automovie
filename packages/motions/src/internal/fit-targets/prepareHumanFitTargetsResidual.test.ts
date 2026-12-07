import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsResidual } from "./prepareHumanFitTargetsResidual";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanFitTargetsResidual", () => {
  test("reports full point distance in millimetres (ignoring bound) and rotation or normal tilt in degrees", () => {
    const reading: IHumanFitTargetsReading = {
      points: [{ x: 0.03, y: 0.04, z: 0 }],
      turns: [AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(45)],
      bones: [],
    };

    // Distance = 0.05 m = 50 mm; bound does not reduce reported residual; no rotation -> 0 deg.
    const pointOnly = prepareHumanFitTargetsResidual(
      { bone: "rightHand", goal: { x: 0, y: 0, z: 0 }, bound: 0.02 },
      0,
    )(reading);
    assert.ok(nclose(pointOnly.point, 50, 1e-9));
    assert.equal(pointOnly.turn, 0);

    // Rotation target at identity -> 45 deg.
    const withRotation = prepareHumanFitTargetsResidual(
      { bone: "rightHand", goal: { x: 0, y: 0, z: 0 }, rotation: ID },
      0,
    )(reading);
    assert.ok(nclose(withRotation.point, 50, 1e-9));
    assert.ok(nclose(withRotation.turn, 45, 1e-9));

    // Normal target (+Y rotated 45 deg about X) -> 45 deg tilt.
    const withNormal = prepareHumanFitTargetsResidual(
      {
        bone: "rightHand",
        goal: { x: 0, y: 0, z: 0 },
        normal: { local: { x: 0, y: 1, z: 0 }, world: { x: 0, y: 1, z: 0 } },
      },
      0,
    )(reading);
    assert.ok(nclose(withNormal.turn, 45, 1e-9));
  });
});
