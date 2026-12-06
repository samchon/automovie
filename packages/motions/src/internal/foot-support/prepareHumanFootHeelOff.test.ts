import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanFoot, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HumanFootRotation } from "./HumanFootRotation";
import { prepareHumanFootHeelOff } from "./prepareHumanFootHeelOff";

/** Where the forefoot is planted, world metres. */
const ANCHOR: IAutoMovieVector3 = { x: 1, y: 0, z: 2 };
/** The ball of the foot in the foot's frame, metres. */
const BALL: IAutoMovieVector3 = { x: 0, y: -0.07, z: 0.14 };

test("gives the toes the pitch the foot was asked for and did not reach, and keeps the ball on its anchor", () => {
  for (const [ask, reached, toes] of [
    [0, -15, 15],
    [-10, -25, 15],
    [0, 5, 0],
  ] as const)
    for (const yaw of [0, 40]) {
      const actual: IAutoMovieQuaternion = HumanFootRotation(yaw, reached);
      const off: IAutoMovieMotionHumanFoot.IHeelOffResult = prepareHumanFootHeelOff(BALL)(
        HumanFootRotation(yaw, ask),
        actual,
        ANCHOR,
      );
      const label: string = `asked ${ask}, reached ${reached}, yaw ${yaw}`;
      assert.ok(nclose(off.toes, toes, 1e-9), label);
      // ankle = anchor - R_reached * contact
      assert.ok(
        vclose(AutoMovieEngineVector3.add(off.ankle, AutoMovieEngineQuaternion.rotateVector(actual, BALL)), ANCHOR, 1e-9),
        label,
      );
    }
});
