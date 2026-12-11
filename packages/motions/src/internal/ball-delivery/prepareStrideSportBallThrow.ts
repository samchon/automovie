import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanStep,
} from "../../authoring";
import type { IStrideSportBallThrow } from "./IStrideSportBallThrow";
import type { Instant } from "./prepare-stride-sport-ball-throw/Instant";
import { admitHumanEntryHeld } from "../action-entry/requireHumanEntryHeld";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/** Compose the stride, arm delivery and spherical release on one clock. */
export function prepareStrideSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStrideSportBallThrow>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { side, ball, stride, target, speed }: IStrideSportBallThrow = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the stride delivery supplies its own ground support",
      fix: "place the delivery after a planted stand",
    }, context.entry.time, context.entry.posture.root);
  const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(context, { prop: ball, side, axis: "ball" });
  if (!held.success) return held;
  const prop: IAutoMovieMotionHumanProp = context.prop(ball).prop;
  const sphere: IAutoMoviePhysicalShapeSphere | undefined = AutoMovieMotionHumanCustody.rigidSphere(
    prop,
  );
  if (sphere === undefined || AutoMovieMotionHumanEntry.holding(context, ball).length !== 1)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "the delivery needs one rigid portable sphere held in the throwing hand alone",
      fix: `enter holding a spherical sports ball solely in the ${side} hand`,
    }, context.entry.time);
  const velocity: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("speed", speed, {
    kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m/s",
  });
  if (!velocity.success) return velocity;

  // Crotin et al. distinguish stride-foot contact, double support and
  // release (PMID 25804970). The seconds are for a short staged throw.
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "stride", length: 0.4, fixed: true, event: false },
        { name: "plant", length: 0.25, fixed: true },
        { name: "release", length: 0.55, fixed: true },
      ],
    });
  const planted: ReturnType<typeof AutoMovieMotionHumanStep.lunge<Instant>> = AutoMovieMotionHumanStep.lunge(
    context,
    {
      phases,
      side: side === "right" ? "left" : "right",
      travel: stride,
      start: "stride",
      time: "plant",
      back: "end",
    },
  );
  if (!planted.success) return planted;
  const based: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [planted.value],
  );
  // Use the overarm row's wrist landmark after the lead foot has landed.
  const releaseTime: number = phases.time("release");
  const released: IAutoMovieResult<IAutoMovieMotionHumanCustody.IWristReleaseFrame, IAutoMovieMotionError, null> =
    readHumanValidation(
      based,
      () => AutoMovieMotionHumanCustody.wristRelease(based, {
        prop: ball,
        side,
        landmark: { x: 0.41, y: 0.25, z: 0.44 },
        point: sphere.transform.position,
        time: releaseTime,
      }),
      releaseTime,
    );
  if (!released.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: planted, parts: [released] });
  const through: ReturnType<typeof AutoMovieMotionHumanCustody.wristLaunchDirection> = AutoMovieMotionHumanCustody.wristLaunchDirection(
    released.value,
    target,
    speed,
  );
  if (!through.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: planted, parts: [through] });

  const arm: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> = readHumanValidation(
    based,
    () => AutoMovieMotionHumanReach.strike(based, {
      phases,
      side,
      limb: `${side}Arm`,
      goal: {
        effector: { type: "held", prop: ball },
        target: { type: "world", transform: released.value.release },
      },
      drive: { type: "speed", speed },
      impact: 1,
      through: through.value,
      follow: AutoMovieMotionHumanFrame.distance(context, "arm", 0.12),
      start: "start",
      time: "release",
      end: "end",
    }),
    releaseTime,
  );
  if (!arm.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: planted, parts: [arm] });
  const launch: ReturnType<typeof AutoMovieMotionHumanCustody.prepareLaunch<Instant>> = AutoMovieMotionHumanCustody.prepareLaunch(
    AutoMovieMotionHumanAuthoring.over(based, [arm.value]),
    {
      phases,
      prop: ball,
      sides: [side],
      time: "release",
      aim: { type: "speed", point: target, speed },
      followDisplayedHand: true,
    },
  );
  if (!launch.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: planted, parts: [arm, launch] });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: planted,
    parts: [
      arm,
      launch,
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
      }),
    ],
    decisive: "release",
  });
}
