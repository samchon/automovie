import type { IAutoMovieHumanJointCentres, IAutoMovieHumanNeutralBody } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanNeutralTurnBody } from "./humanNeutralTurnBody";

describe("humanNeutralTurnBody", () => {
  const body: IAutoMovieHumanNeutralBody = humanNeutralTurnBody([
    joint("hips", null, [0, 1000, 0], [0, 1100, 0]),
    joint("leftUpperLeg", "hips", [0, 950, 90], [30, 550, 90]),
  ]);

  test("reads a bone's unit direction from its position toward its aim", () => {
    assert.deepEqual(body.direction("hips"), [0, 1, 0]);
    assert.deepEqual(body.direction("leftUpperLeg"), [30 / Math.hypot(30, 400), -400 / Math.hypot(30, 400), 0]);
  });

  test("measures the displacement between two bones' positions", () => {
    assert.deepEqual(body.between("hips", "leftUpperLeg"), [0, -50, 90]);
    assert.deepEqual(body.between("leftUpperLeg", "hips"), [0, 50, -90]);
  });
});

function joint(
  bone: string,
  parent: string | null,
  position: [number, number, number],
  toward: [number, number, number],
): IAutoMovieHumanJointCentres.IJoint {
  return { bone, parent, position, toward, tip: null, radius: 1 } as IAutoMovieHumanJointCentres.IJoint;
}
