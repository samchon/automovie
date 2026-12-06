import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A staged strike commits on its local clock and responds only to target
 * motion observed early enough to correct before the contact cue.
 *
 * Scenarios:
 *
 * 1. All three modes agree on a stationary prop.
 * 2. A prop moving early shifts the corrected wrist's contact demand by its
 *    70 mm displacement. The launch path stays fixed and the two plans agree
 *    before the prop begins moving.
 * 3. A prop moving within 25 ms of the contact changes only the live path.
 * 4. The correction preserves the exact cue and reads identically in reverse
 *    time order, even though the occurrence starts at film second two.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios specify each tracking mode, movement window, exact cue and playback order.
 * @evidence contracts/development/testing.md#behavioral-verification Composes the public strike and samples its public prepared evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Predicts the world wrist displacement from the prop's stated translation and the cutoff where no correction can start.
 */
export async function test_motions_authoring_weapon_strike_tracking(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  const start: number = 0.15;
  const contact: number = start + 0.7;
  const offset: number = 2;
  const shift: number = 0.07;
  const position: IAutoMovieVector3 = body.poseResolution
    .prepareBones(["rightUpperArm"])
    .map(entry.entry.pose)[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const frame: IAutoMovieRigidTransform = {
    position: {
      x: position.x - 0.12,
      y: position.y - 0.16,
      z: position.z + 0.37,
    },
    rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  };
  function prepare(
    tracking: NonNullable<IAutoMovieMotionHumanWeapon.IStrike["tracking"]>,
    at: (t: number) => number,
  ): { wrist(t: number): IAutoMovieVector3; motion: IAutoMovieMotionHumanPrepared } {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture: entry.entry.posture,
        offset,
        props: [
          {
            subject: "pad",
            frame,
            points: {},
            motion: (t: number): IAutoMovieRigidTransform => ({
              ...frame,
              position: {
                ...frame.position,
                x: frame.position.x + at(t - offset),
              },
            }),
          },
        ],
      },
    );
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "ready", length: start, fixed: true },
        { name: "delivery", length: 0.7, fixed: true },
        { name: "contact", length: 0.5, fixed: true },
      ],
    });
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
      context,
      {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [
          AutoMovieMotionHumanWeapon.strike(context, {
            phases,
            limb: "rightArm",
            effector: { type: "hand", side: "right", surface: "fist" },
            target: { type: "root", entity: "pad" },
            outcome: { type: "land" },
            impact: 0.78,
            peak: {
              key: "test.punch.peak",
              novice: 1,
              elite: 1,
              unit: "m/s",
              source: {
                type: "provisional",
                missing: "a synthetic stage speed that isolates timing",
              },
            },
            start: "delivery",
            time: "contact",
            end: "end",
            tracking,
          }),
        ],
      },
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const hand = body.poseResolution.prepareBones(["rightHand"]);
    const frames = motion.inputs.map(({ target, delay }) =>
      AutoMovieMotionHumanFrame.prepareSample(context, {
        target,
        ...(delay === undefined ? {} : { delay }),
      }),
    );
    return {
      motion,
      wrist: (t: number): IAutoMovieVector3 =>
        hand.map(display(read(t, frames.map((sample) => sample(t)), undefined, context.entry.posture)))[
          AutoMovieEngineBoneIndex.rightHand
        ]!.worldPosition,
    };
  }

  const stationary = (): number => 0;
  const early = (t: number): number => shift * Math.min(1, Math.max(0, (t - start - 0.12) / 0.13));
  const late = (t: number): number => shift * Math.min(1, Math.max(0, (t - contact + 0.025) / 0.025));
  const launch = prepare("launch", stationary);
  const initial: IAutoMovieVector3 = launch.wrist(contact);
  const moved: IAutoMovieVector3 = { ...initial, x: initial.x + shift };
  const precision: number = 1e-6;
  TestValidator.predicate("stationary target agrees in every mode", () =>
    vclose(prepare("live", stationary).wrist(contact), initial, precision) &&
    vclose(prepare("corrected", stationary).wrist(contact), initial, precision),
  );

  const observed = prepare("corrected", early);
  TestValidator.predicate("only corrected follows early motion after launch", () =>
    vclose(observed.wrist(start + 0.1), launch.wrist(start + 0.1), precision) &&
    vclose(observed.wrist(contact), moved, precision) &&
    vclose(prepare("launch", early).wrist(contact), initial, precision),
  );
  TestValidator.predicate("late displacement only changes the live plan", () =>
    vclose(prepare("live", late).wrist(contact), prepare("live", () => shift).wrist(contact), precision) &&
    vclose(prepare("corrected", late).wrist(contact), initial, precision) &&
    vclose(prepare("launch", late).wrist(contact), initial, precision),
  );

  const seconds: readonly number[] = [
    start + 0.1,
    start + 0.42,
    contact,
    contact + 0.12,
  ];
  const forward: IAutoMovieVector3[] = seconds.map(observed.wrist);
  const backward: IAutoMovieVector3[] = [...seconds].reverse().map(observed.wrist).reverse();
  TestValidator.predicate("the contact cue and reads replay", () =>
    observed.motion.events.some((event) => event.name === "contact" && event.time === contact) &&
    forward.every((point, i) => vclose(point, backward[i]!, precision)),
  );
}
