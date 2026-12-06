import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAerial,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Preserve the canopy descent's action clock and airborne handoff.
 *
 * Scenarios:
 *
 * 1. Plan an airborne entrance through opening, a 1.2 s inflation and
 *    touchdown. Each seeded placement reads its landing frame at the exit once.
 *    A later placement and a new seed keep the local cues.
 * 2. Touchdown is decisive and the plan creates no ground contacts.
 * 3. A supported entry and a canopy trigger too close to the ground refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the cue order, airborne endpoint, seed replay and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification The public template prepares an in-memory airborne performer and retains typed refusal axes.
 * @evidence contracts/development/testing.md#independent-expectations The authored inflation duration fixes the cue separation. The landing frame binds once at the film exit. Airborne recovery and placement explain the empty contacts and local cue clock.
 */
export async function test_motions_sport_canopy_descent_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanAerial.ICanopyDescent = {
    drag: 0.5,
    canopy: { height: 120, drag: 35, inflation: 1.2 },
    keys: [
      {
        time: "deploy",
        posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
      },
      {
        time: "full",
        stop: true,
        posture: { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} },
      },
    ],
  };
  const options: motionActionContext.IOptions = {
    at: { x: 3, y: 2400, z: -2 },
    base: { kind: "airborne" },
    supports: [],
  };
  const reads: number[] = [];
  function descentAt(
    placement: motionActionContext.IOptions,
  ): IAutoMovieMotionHumanPrepared {
    const context: IAutoMovieMotionHumanActionContext<
      AutoMovieMotionHumanAerial.ICanopyDescent
    > = motionActionContext(
      body,
      {
        ...params,
        land: { type: "root", entity: "landing" },
      },
      placement,
    );
    const root: IAutoMovieVector3 =
      context.entry.pose.root?.translation ?? context.entry.posture.root;
    const frame: IAutoMovieRigidTransform = {
      position: { x: root.x, y: 0, z: root.z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const landing: IAutoMovieMotionHumanPropReader = {
      prop: { subject: "landing", frame, points: {} },
      frame(second: number): IAutoMovieRigidTransform {
        reads.push(second);
        return frame;
      },
    };
    return AutoMovieMotionHumanAerial.canopyDescent({
      ...context,
      prop: (subject: string): IAutoMovieMotionHumanPropReader =>
        subject === "landing" ? landing : context.prop(subject),
    });
  }
  const plan: IAutoMovieMotionHumanPrepared = descentAt(options);
  const shifted: IAutoMovieMotionHumanPrepared = descentAt({
    ...options,
    offset: 25,
    seed: "canopy-second-take",
  });
  TestValidator.equals("one landing read at each film exit", reads, [0, 25]);
  TestValidator.equals(
    "descent cues",
    plan.events.map(({ name }): string => name),
    ["opened", "inflated", "touchdown"],
  );
  const [opened, inflated, touchdown] = plan.events;
  TestValidator.predicate(
    "opening and inflation come before touchdown at action-local seconds",
    opened!.time > 0 &&
      nclose(inflated!.time, opened!.time + 1.2, 1e-9) &&
      inflated!.time < touchdown!.time &&
      nclose(touchdown!.time, plan.end, 1e-9),
  );
  TestValidator.predicate(
    "placement and seed preserve the local cues",
    shifted.events.length === plan.events.length &&
      shifted.events.every(
        ({ name, time }, index: number): boolean =>
          name === plan.events[index]!.name &&
          nclose(time, plan.events[index]!.time, 1e-9),
      ),
  );
  TestValidator.equals(
    "airborne handoff",
    [plan.decisive, plan.ends?.kind, plan.contacts.length],
    ["touchdown", "airborne", 0],
  );

  const supported: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanAerial.canopyDescent(
        motionActionContext(body, params, {
          ...options,
          base: { kind: "standing" },
        }),
      ),
  );
  const tooLow: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanAerial.canopyDescent(
        motionActionContext(
          body,
          { ...params, canopy: { ...params.canopy, height: 1 } },
          options,
        ),
      ),
  );
  TestValidator.equals(
    "supported entry",
    [supported?.kind, supported?.axis],
    ["base", "base"],
  );
  TestValidator.equals(
    "late inflation",
    [tooLow?.kind, tooLow?.axis],
    ["parameter", "canopy.height"],
  );
}
