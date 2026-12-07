import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { danceFootworkOver } from "./danceFootworkOver";

describe("danceFootworkOver", () => {
  test("centres hips horizontally over the ankles, subtracts crouch, and drops further across a wide split", async () => {
    const body = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const identity = AutoMovieEngineQuaternion.identity();

    function foot(at: (t: number) => IAutoMovieVector3): IDanceFootworkFoot {
      return {
        primitive: { channels: ["leftLeg"], start: 0, end: 2, write: (posture) => posture },
        placed: (t: number) => ({ ankle: at(t), rotation: identity }),
        contacts: [],
      };
    }

    const feet = {
      left: foot((t: number): IAutoMovieVector3 =>
        t < 1 ? { x: 0.28, y: 0.08, z: 0.3 } : { x: 0.65, y: 0.08, z: 0.3 },
      ),
      right: foot((t: number): IAutoMovieVector3 =>
        t < 1 ? { x: 0.12, y: 0.08, z: 0.3 } : { x: -0.25, y: 0.08, z: 0.3 },
      ),
    };

    const upright = danceFootworkOver(body, context.entry, () => 0, feet, 0.02);
    const crouched = danceFootworkOver(body, context.entry, () => 0, feet, 0.08);

    const narrowUpright: IAutoMovieVector3 = upright(0);
    const narrowCrouched: IAutoMovieVector3 = crouched(0);
    const wideSplit: IAutoMovieVector3 = upright(1.5);

    assert.ok(Math.abs(narrowUpright.x - 0.2) <= 1e-9);
    assert.ok(Math.abs(narrowUpright.z - 0.3) <= 1e-9);
    assert.ok(Math.abs(narrowUpright.y - narrowCrouched.y - 0.06) <= 1e-6);
    assert.ok(wideSplit.y < narrowUpright.y - 0.02);
  });
});
