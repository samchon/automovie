import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLook,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm as auditArmTangle } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { LOOK_HOLD } from "./LOOK_HOLD";

/**
 * Turn the eyes, head and trunk to a target, at once or, when cued by
 * something seen or heard, after the performer's reaction time: the
 * orienting response of a bystander.
 *
 * Preserves the performer's entered base when seated, kneeling, carried,
 * holding a prop, or standing in an active posture (bent knees, pitched/leaning
 * trunk, or raised arm), while letting a neutral or resting upright standing
 * entry settle its free arms cleanly on `Base.stand`.
 */
export function everydayLook(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>,
  field: number | "recruited" = 60,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const cue: IAutoMovieMotionHumanLook.IParams["cue"] = context.params.cue;
  const recruit: IAutoMovieMotionHumanGaze.Recruit =
    context.params.recruit ?? "auto";
  const standing: boolean =
    context.carrier === undefined && context.entry.base.kind === "standing";
  const preserveEnteredStanding: boolean =
    standing && isActiveStandingLookEntry(context.body, context.entry);
  const hanging: readonly AutoMovieHumanSide[] = standing
    ? (["left", "right"] as const).filter(
        (side: AutoMovieHumanSide): boolean =>
          context.entry.holds[side] === undefined,
      )
    : [];
  const focus: IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> =
    AutoMovieMotionHumanFrame.of(context, { target: context.params.target });
  if (!focus.success) return focus;
  const target: IAutoMovieMotionFrameTarget = focus.value;
  const oriented: ReturnType<typeof AutoMovieMotionHumanLook.orienting> =
    AutoMovieMotionHumanLook.orienting(context, {
      target,
      recruit,
      field,
      hold: LOOK_HOLD,
      ...(cue === undefined ? {} : { cue }),
      ...(context.params.duration === undefined
        ? {}
        : { duration: context.params.duration }),
    });
  if (!oriented.success) return withContactWarnings(oriented, focus);
  const { phases, timing }: AutoMovieMotionHumanLook.IOriented = oriented.value;
  const action: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    // A look holds no contact beyond the base, so it can be cut anywhere.
    interrupts: {
      any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      walk: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      run: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
    },
    // Over a carrier a look claims the head, and the trunk when the shift
    // recruits it.
    overlay: true,
    phases,
    base:
      standing && !preserveEnteredStanding
        ? AutoMovieMotionHumanBase.stand(context, { phases })
        : AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanLook.at(context, {
        phases,
        target,
        recruit,
        track: "live",
        start: "turn",
        end: "end",
        fall: 0,
        // A cued shift leads with the eyes; a willed one starts every part
        // together.
        ...(cue === undefined ? {} : { cue }),
        // A trunk turned while standing lets free arms clear the torso/thighs
        // without disturbing any arm holding a prop in custody.
        ...(hanging.length === 0 ? {} : { hanging }),
      }),
      timing,
    ],
  });
  return withContactWarnings(action, focus, oriented);
}

/**
 * Whether a standing entry holds a prop or an active athletic/raised posture
 * (bent knees, pitched/leaning trunk, or forward/outward raised upper arm)
 * that `Base.stand` would erase into neutral attention-pose.
 *
 * Unrelaxed straight-down arms (`[0, 0, 0]`) or pocketed/behind-hip resting
 * arms return false so `Base.stand` settles them clear of the hips/thighs.
 */
function isActiveStandingLookEntry(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanActionContext["entry"],
): boolean {
  if (entry.holds.left !== undefined || entry.holds.right !== undefined)
    return true;
  let active: boolean =
    Math.abs(entry.posture.pitch ?? 0) > ACTIVE_TRUNK_DEGREES ||
    Math.abs(entry.posture.roll ?? 0) > ACTIVE_TRUNK_DEGREES;
  if (!active) {
    for (const bone of ["spine", "chest"] as const) {
      const actual: readonly [number, number, number] = readEntryJoint(
        entry,
        bone,
      );
      const neutral: readonly [number, number, number] =
        body.upright.joints[bone] ?? ZERO_ANGLES;
      if (
        Math.abs(actual[0] - neutral[0]) > ACTIVE_TRUNK_DEGREES ||
        Math.abs(actual[1] - neutral[1]) > ACTIVE_TRUNK_DEGREES
      ) {
        active = true;
        break;
      }
    }
  }
  if (!active) {
    for (const bone of ["leftLowerLeg", "rightLowerLeg"] as const) {
      const actual: readonly [number, number, number] = readEntryJoint(
        entry,
        bone,
      );
      if (Math.abs(actual[0]) > ACTIVE_KNEE_DEGREES) {
        active = true;
        break;
      }
    }
  }
  if (!active) {
    for (const side of ["left", "right"] as const) {
      const upper: readonly [number, number, number] = readEntryJoint(
        entry,
        `${side}UpperArm`,
      );
      const flexion: number = wrapSignedDegrees(upper[0]);
      const abduction: number = wrapSignedDegrees(upper[1]);
      // Ignore Euler-wrapped behind-hip/pocket orientations (|abduction| > 90)
      // and straight-down unrelaxed arms near 0 deg; preserve genuinely raised
      // forward or abducted arms.
      if (
        Math.abs(abduction) <= 90 &&
        ((flexion > ACTIVE_ARM_FLEXION_DEGREES && flexion <= 145) ||
          abduction > ACTIVE_ARM_ABDUCTION_DEGREES)
      ) {
        active = true;
        break;
      }
    }
  }
  if (!active) return false;
  // Never freeze a self-penetrating free-arm pose (e.g., two-handed hammer
  // release where forearms overlap): settle free arms clear on `Base.stand`.
  const bones = preparePoseBones(body)(entry.pose);
  const placed = prepareHumanColliderPlacement(body)(bones);
  return (
    auditArmTangle(body, "left")(bones, placed, hasAnyTangle) === 0 &&
    auditArmTangle(body, "right")(bones, placed, hasAnyTangle) === 0
  );
}

function hasAnyTangle(degrees: number): boolean {
  return degrees > 0;
}

function readEntryJoint(
  entry: IAutoMovieMotionHumanActionContext["entry"],
  bone: AutoMovieHumanoidBone,
): readonly [number, number, number] {
  const posed = entry.pose.joints.find((j) => j.bone === bone);
  if (posed !== undefined)
    return [posed.flexion ?? 0, posed.abduction ?? 0, posed.twist ?? 0];
  return entry.posture.joints[bone] ?? ZERO_ANGLES;
}

function wrapSignedDegrees(angle: number): number {
  const wrapped: number = ((angle + 180) % 360 + 360) % 360 - 180;
  return wrapped === -180 ? 180 : wrapped;
}

const ZERO_ANGLES: readonly [number, number, number] = [0, 0, 0];
const ACTIVE_TRUNK_DEGREES: number = 10;
const ACTIVE_KNEE_DEGREES: number = 22;
const ACTIVE_ARM_FLEXION_DEGREES: number = 20;
const ACTIVE_ARM_ABDUCTION_DEGREES: number = 25;
