import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandFeet } from "./prepareStandFeet";
import { prepareWriteStandFeet } from "./prepareWriteStandFeet";

describe("prepareWriteStandFeet", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const write = prepareWriteStandFeet(body)(prepareStandFeet(body)(context.entry, 0));
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const written: IAutoMovieMotionHumanPosture = write(posture, 1);

  test("sets each leg's goal rotation and bearing contact, the toes unflexed by the end", () => {
    for (const side of ["left", "right"] as const) {
      assert.notEqual(written.limbs[`${side}Leg`]?.rotation, undefined, side);
      assert.notEqual(written.limbs[`${side}Leg`]?.contact, undefined, side);
      assert.equal(written.joints[`${side}Toes`]![0], 0, side);
    }
  });

  test("moves the written feet with a support's carry", () => {
    const carry: IAutoMovieMotionHumanSupportCarry.ICarry = {
      point: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: p.x + 1 }),
      turn: { x: 0, y: 0, z: 0, w: 1 },
      yaw: 0,
    };
    const moved: IAutoMovieMotionHumanPosture = write({ ...posture, root: { ...posture.root, x: posture.root.x + 1 } }, 1, carry);
    for (const side of ["left", "right"] as const) {
      const was: IAutoMovieVector3 = written.limbs[`${side}Leg`]!.point;
      assert.ok(vclose(moved.limbs[`${side}Leg`]!.point, { ...was, x: was.x + 1 }, 1e-9), side);
    }
  });
});
