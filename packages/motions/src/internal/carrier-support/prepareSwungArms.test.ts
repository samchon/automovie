import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readPreparedHumanPlan } from "../action-preparation/readPreparedHumanPlan";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareSwungArms } from "./prepareSwungArms";

describe("prepareSwungArms", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const [flexion, abduction, twist]: readonly [number, number, number] =
    standing.joints.rightUpperArm ?? [0, 0, 0];
  // The right arm hangs 20° adducted into its thigh, which a hanging arm is
  // let out of.
  const entered: number = abduction - 20;
  const hanging: IAutoMovieMotionHumanPosture = {
    ...standing,
    joints: { ...standing.joints, rightUpperArm: [flexion, entered, twist] },
  };
  function rightUpperArm(posture: IAutoMovieMotionHumanPosture): readonly [number, number, number] {
    const angles: IAutoMovieMotionHumanPosture["joints"]["rightUpperArm"] = posture.joints.rightUpperArm;
    assert.ok(angles !== undefined);
    return angles;
  }
  function still(
    posture: IAutoMovieMotionHumanPosture,
    plan: Partial<IAutoMovieMotionHumanActionPlan> = {},
  ): IAutoMovieMotionHumanActionPlan {
    return { end: 2, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => posture, ...plan };
  }

  test("lets the hanging arm out of the plan its preparation settles", (): void => {
    // The provisional plan stands quiet, and only its preparation lays the
    // right arm into the thigh, as a grip's trajectory settles a ride.
    const settled: IAutoMovieMotionHumanActionPlan = still(hanging, { events: [{ name: "settled", time: 1 }] });
    let preparations: number = 0;
    const provisional: IAutoMovieMotionHumanActionPlan = still(standing, {
      prepare: (): ReturnType<NonNullable<IAutoMovieMotionHumanActionPlan["prepare"]>> => {
        ++preparations;
        return { success: true, value: settled };
      },
    });
    const swung: IAutoMovieMotionHumanActionPlan = prepareSwungArms(provisional, body, ["right"]);
    assert.equal(preparations, 0);
    const prepared: IAutoMovieMotionHumanActionPlan = requireMotionValue(readPreparedHumanPlan(swung));
    assert.equal(preparations, 1);
    assert.deepEqual(prepared.events, settled.events);
    const posture: IAutoMovieMotionHumanPosture = prepared.posture(1);
    const letOut: number = rightUpperArm(posture)[1];
    assert.ok(letOut > entered && !nclose(letOut, entered), `rightUpperArm abduction ${letOut}°`);
    assert.deepEqual(posture.joints.leftUpperArm, hanging.joints.leftUpperArm);
  });

  test("leaves a demand without a swung arm to the plan's own reader", (): void => {
    const swung: IAutoMovieMotionHumanActionPlan = prepareSwungArms(
      still(hanging, {
        preparePosture: (): IAutoMovieMotionHumanActionPlan.Read => (): IAutoMovieMotionHumanPosture => hanging,
      }),
      body,
      ["right"],
    );
    const others: readonly AutoMovieMotionHumanChannel[] = [
      "root", "trunk", "head", "leftLeg", "rightLeg", "leftArm", "leftHand", "rightHand",
    ];
    assert.equal(swung.preparePosture!(others)(1), hanging);
    const demanded: number = rightUpperArm(swung.preparePosture!(["rightArm"])(1))[1];
    assert.ok(demanded > entered && !nclose(demanded, entered), `rightUpperArm abduction ${demanded}°`);
  });

  test("clears a demanded arm against the whole posture, not the demand's stale channels", (): void => {
    // The whole posture spreads the right thigh 35° out under the hanging
    // hand. A selective reader keeps only its demanded channels current, and
    // this one leaves that thigh where it stood.
    const { rightLeg: _goal, ...limbs }: IAutoMovieMotionHumanPosture["limbs"] = hanging.limbs;
    const [thigh, spread, turn]: readonly [number, number, number] = hanging.joints.rightUpperLeg ?? [0, 0, 0];
    const spreading: IAutoMovieMotionHumanPosture = {
      ...hanging,
      limbs,
      joints: { ...hanging.joints, rightUpperLeg: [thigh, spread + 35, turn] },
    };
    const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(body, ["right"]);
    const cleared: number = rightUpperArm(swing(spreading))[1];
    const stood: number = rightUpperArm(swing(hanging))[1];
    assert.ok(Math.abs(cleared - stood) > 1, `the thigh moves the arm's clearance from ${stood}° to ${cleared}°`);
    const swung: IAutoMovieMotionHumanActionPlan = prepareSwungArms(
      still(spreading, {
        preparePosture: (): IAutoMovieMotionHumanActionPlan.Read => (): IAutoMovieMotionHumanPosture => hanging,
      }),
      body,
      ["right"],
    );
    const whole: readonly [number, number, number] = rightUpperArm(swung.posture(1));
    const demanded: readonly [number, number, number] = rightUpperArm(swung.preparePosture!(["rightArm"])(1));
    for (const axis of [0, 1, 2] as const)
      assert.ok(nclose(demanded[axis], whole[axis]), `rightUpperArm[${axis}] ${demanded[axis]} against ${whole[axis]}`);
  });
});
