import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanOperand } from "../motion-compiler/composition/prepareHumanOperand";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IStrideSportBallThrow } from "./IStrideSportBallThrow";
import type { Instant } from "./prepare-stride-sport-ball-throw/Instant";
import { prepareStrideRelease } from "./prepare-stride-sport-ball-throw/prepareStrideRelease";

/** Compose the stride, arm delivery and spherical release on one clock. */
export function prepareStrideSportBallThrow(
  context: IAutoMovieMotionHumanActionContext<IStrideSportBallThrow>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { side, ball, stride, target, speed }: IStrideSportBallThrow = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the stride delivery supplies its own ground support",
      fix: "place the delivery after a planted stand",
    }, context.entry.time, context.entry.posture.root);
  const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    { prop: ball, side, axis: "ball" },
  );
  if (!held.success) return held;
  const found: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, ball);
  if (!found.success) return found;
  const prop: IAutoMovieMotionHumanProp = found.value.prop;
  const sphere: IAutoMoviePhysicalShapeSphere | undefined = AutoMovieMotionHumanCustody.rigidSphere(
    prop,
  );
  if (
    sphere === undefined ||
    AutoMovieMotionHumanEntry.holding(context, ball).length !== 1
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: ball,
      reason: "the delivery needs one rigid portable sphere held in the throwing hand alone",
      fix: `enter holding a spherical sports ball solely in the ${side} hand`,
    }, context.entry.time);
  const velocity: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "speed",
    speed,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "m/s",
    },
  );
  if (!velocity.success) return velocity;

  // Crotin et al. distinguish stride-foot contact, double support and
  // release (PMID 25804970). The seconds are for a short staged throw.
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Instant>> =
    AutoMovieMotionHumanPhases.sequenceResult<Instant>(context, {
      phases: [
        { name: "stride", length: 0.4, fixed: true, event: false },
        { name: "plant", length: 0.25, fixed: true },
        { name: "release", length: 0.55, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  const planted: IAutoMovieMotionHumanAuthoring.IPartOutcome = prepareHumanOperand(
    context,
    phases,
    "stepLunge",
    {
      type: "stepLunge",
      props: {
        side: side === "right" ? "left" : "right",
        travel: stride,
        start: "stride",
        time: "plant",
        back: "end",
      },
    },
    0,
  );
  if ("success" in planted && !planted.success)
    return withContactWarnings(prepareHumanBaseOnly(context, { clocks: [phases], parts: [planted] }), clock);
  const stance: IAutoMovieMotionHumanPreparedPart = "success" in planted
    ? planted.value
    : planted;
  const based: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [stance],
  );
  // Use the overarm row's wrist landmark after the lead foot has landed.
  const releaseTime: number = phases.time("release");
  const released: IAutoMovieResult<IAutoMovieMotionHumanCustody.IWristReleaseFrame, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanCustody.wristRelease(based, {
      prop: ball,
      side,
      landmark: { x: 0.41, y: 0.25, z: 0.44 },
      point: sphere.transform.position,
      time: releaseTime,
    });
  if (!released.success)
    return withContactWarnings(prepareHumanBaseWithPart(context, { clocks: [phases], parts: [planted, released] }), clock);
  const through: ReturnType<typeof AutoMovieMotionHumanCustody.wristLaunchDirection> = AutoMovieMotionHumanCustody.wristLaunchDirection(
    released.value,
    target,
    speed,
  );
  if (!through.success)
    return withContactWarnings(prepareHumanBaseWithPart(context, {
      clocks: [phases],
      parts: [planted, withContactWarnings(through, released)],
    }), clock);
  // The stride's findings precede those of the release frame read on it.
  return withContactWarnings(
    prepareStrideRelease(context, {
      clocks: [phases],
      parts: [stance],
      operands: [
        {
          type: "reachStrike",
          props: {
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
          },
        },
        {
          type: "custodyLaunch",
          props: {
            prop: ball,
            sides: [side],
            time: "release",
            aim: { type: "speed", point: target, speed },
            followDisplayedHand: true,
          },
        },
        { type: "handShape", props: { side, shape: "flat", start: "release" } },
      ],
      interrupts: {
        any: [
          {
            window: { start: "release", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("smooth"),
          },
        ],
      },
    }),
    clock,
    "success" in planted ? planted : undefined,
    released,
    through,
  );
}
