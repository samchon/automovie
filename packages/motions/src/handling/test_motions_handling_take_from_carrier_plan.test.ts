import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Pin the displayed-object pickup's grip and its earlier standing cut.
 *
 * Scenarios:
 * 1. Take the displayed carton and keep the grip at closure.
 * 2. Walking still waits for lift completion. Negative lift is refused.
 */
export async function test_motions_handling_take_from_carrier_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: 0.8, z: 0.37 }, yaw: 0 },
  );
  const params: IAutoMovieMotionHumanPickUp.IParams = {
    prop: carton.subject,
    handle: "right",
    hand: "left",
    lift: 0,
  };
  const context = motionActionContext(body, params, {
    props: [carton],
    at: { x: -0.57, y: 0, z: 0 },
  });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanHandling.takeFromCarrier(context);
  TestValidator.equals(
    "take records closure and retains the carton",
    [motion.decisive, ...motion.holds.map(({ side, prop }) => [side, prop])],
    ["gripClosed", ["left", "carton"]],
  );
  TestValidator.equals(
    "the standing cut takes the closed grip",
    motion.interrupts.stand?.map(({ window, keep }) => [window.start, keep]),
    [
      [0, undefined],
      ["gripClosed", ["grip"]],
    ],
  );
  TestValidator.equals(
    "walking still waits for lift",
    motion.interrupts.walk?.[0]?.window.start,
    "lifted",
  );
  TestValidator.equals("negative lift stays refused",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHandling.takeFromCarrier({
        ...context,
        params: { ...params, lift: -0.01 },
      }),
    )?.axis,
    "lift",
  );
}
