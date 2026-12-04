import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { assert } from "../../../../../../test/src/support/unit";

import { prepareHumanArmTrajectorySiteEqualities } from "./prepareHumanArmTrajectorySiteEqualities";
import { prepareHumanArmTrajectorySiteRegion } from "./prepareHumanArmTrajectorySiteRegion";

export function test_motions_posture_arm_site_equalities(): void {
  const error: Parameters<
    ReturnType<typeof prepareHumanArmTrajectorySiteEqualities>
  >[0] = {
    offsets: [3, -4],
    index: [2, 7],
    offsetRows: [
      [2, 1],
      [-1, 3],
    ],
  };
  const outside: IAutoMovieMotionHumanQuadraticProgram.IRow[] =
    prepareHumanArmTrajectorySiteEqualities(2.5, "site")(error);
  assert.deepEqual(
    outside,
    [
      { key: "site|0", index: [2, 7], coef: [2, 1], l: -1.5, u: -1.5 },
      { key: "site|1", index: [2, 7], coef: [-1, 3], l: 2, u: 2 },
    ],
    "the hard coordinates of the projected point",
  );
  assert.deepEqual(
    prepareHumanArmTrajectorySiteEqualities(6, "site")(error).map(
      ({ l, u }) => [Math.abs(l), Math.abs(u)],
    ),
    [
      [0, 0],
      [0, 0],
    ],
    "a contact in the disc remains fixed",
  );
  assert.deepEqual(
    prepareHumanArmTrajectorySiteEqualities(0, "site")({
      ...error,
      offsets: [3, -4, 2],
      offsetRows: [...error.offsetRows, [0, 2]],
    }).map(({ l, u }) => [l, u]),
    [
      [-3, -3],
      [4, 4],
      [-2, -2],
    ],
    "a point site fixes three components",
  );
  assert.deepEqual(
    prepareHumanArmTrajectorySiteRegion(2 * Math.SQRT2, "site", 8)(error),
    [
      { key: "site|0", index: [2, 7, 8], coef: [2, 1, -2], l: -1, u: -1 },
      { key: "site|0|box", index: [8], coef: [1], l: -2, u: 0 },
      { key: "site|1", index: [2, 7, 9], coef: [-1, 3, -2], l: 2, u: 2 },
      { key: "site|1|box", index: [9], coef: [1], l: 0, u: 2 },
    ],
    "a freely selected contact stays inside the authored region",
  );
}
