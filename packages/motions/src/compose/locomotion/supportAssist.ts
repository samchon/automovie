import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineCompositionPose,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMovieResolveMutualGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "../internal/HUMAN_TARGET_DEFAULTS";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportKeyPreferred } from "./supportKey";
import { prepareSupportContactOnFloors } from "./supportContact";
import { prepareMotionMeetingPlace } from "../internal/motionMeetingPlace";
import { GET_UP_POSES_POSES } from "../floor/getUpPoses";
import { GET_UP_POSES_SECONDS } from "../floor/getUpPoses";
import { SUPPORT_ASSIST_CONTACTS } from "./SUPPORT_ASSIST_CONTACTS";
import { SUPPORT_ASSIST_ROLES } from "./SUPPORT_ASSIST_ROLES";

/*
 * The synchronized grip's point at the current support key.
 * Parameter context: The support action's context.
 * Returns: The grip reader of a contact, then of a phase, if assistance is
 * authored.
 */
export function prepareSupportAssist(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
): OptionalGripReader {
  const assist: IAutoMovieMotionHumanSupport.IAssist | undefined =
    context.params.assist;
  if (assist === undefined) return undefined;
  const meeting: IAutoMovieMotionMeeting = context.meeting(
    kind(assist.hand),
    assist.role,
    {
      role: assist.role === "helper" ? "helped" : "helper",
      subject: assist.partner,
    },
  );
  const hand: IAutoMovieMotionHumanSupport.Part = `${assist.hand}Hand`;
  const keys: readonly IAutoMovieVector3[] = SUPPORT_ASSIST_CONTACTS.map(
    (phase: Phase): IAutoMovieVector3 =>
      prepareMotionMeetingPlace(meeting, phase)(context.entry.posture).point,
  );
  const last: number = keys.length - 1;
  const segments: readonly ReturnType<
    typeof AutoMovieEngineVector3.prepareLerp
  >[] = keys
    .slice(0, last)
    .map(
      (
        key: IAutoMovieVector3,
        index: number,
      ): ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =>
        AutoMovieEngineVector3.prepareLerp(key, keys[index + 1]!),
    );
  return (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): ((phase: number) => GripPoint) => {
    if (
      contact.part !== hand ||
      contact.kind !== "grip" ||
      contact.target === "on" ||
      contact.target?.kind !== "person" ||
      contact.target.subject !== assist.partner
    )
      return (): undefined => undefined;
    return (phase: number): GripPoint => {
      const before: number = Math.floor(phase);
      return phase === before || before < 0 || before >= last
        ? keys[before]
        : segments[before]!(phase - before);
    };
  };
}

/*
 * The common hand trajectory of two supports during an assisted rise. First the
 * helper takes the supported person's displayed palm where it lies. Then both
 * bring the clasp up through sitting as the helped person takes weight on the
 * feet. The ordinary support planner owns the transitions.
 */

/*
 * Build a meeting from the lying palm and the two subsequent shoulder
 * configurations.
 */
function kind(side: AutoMovieHumanSide): IAutoMovieMotionMeetingKind {
  const left: boolean = side === "left";
  const step: number = supportAssistStep();
  return {
    name: `support-assist:${side}`,
    roles: SUPPORT_ASSIST_ROLES,
    contacts: {
      take: HUMAN_TARGET_DEFAULTS.ahead,
      seat: HUMAN_TARGET_DEFAULTS.ahead,
      lift: HUMAN_TARGET_DEFAULTS.ahead,
    },
    timing: (): IAutoMovieMotionMeetingTiming => ({
      ready: step,
      stroke: 2 * step,
      relax: SUPPORT_ASSIST_CONTACTS.length * step,
    }),
    place: (
      roles: readonly IAutoMovieMotionMeetingRole[],
    ): Record<Phase, IAutoMovieVector3> => {
      const helped: IAutoMovieMotionMeetingRole = roles.find(
        (r: IAutoMovieMotionMeetingRole): boolean => r.name === "helped",
      )!;
      const helper: IAutoMovieMotionMeetingRole = roles.find(
        (r: IAutoMovieMotionMeetingRole): boolean => r.name === "helper",
      )!;
      const entry: IAutoMovieMotionHumanPosture = posture(helped);
      const hip: IAutoMovieVector3 =
        helped.bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
      const seat: IAutoMovieVector3 = { x: hip.x, y: 0, z: hip.z };
      const sitting: IAutoMovieMotionHumanPosture = prepareSupportKeyPreferred(
        helped.body,
        entry,
        {
          contacts: [{ part: "seat", kind: "bear" }],
          prefer: GET_UP_POSES_POSES.sit,
        },
      )(entry, (): IAutoMovieVector3 => seat);

      // The helper stays on the same planted feet through both keys.
      const standing: IAutoMovieMotionHumanPosture = posture(helper);
      const hold: IAutoMovieVector3 = prepareShoulder(
        helper.body,
        left,
      )(prepareSquat(helper.body, standing)(standing));
      const shoulder: (at: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 =
        prepareShoulder(helped.body, left);
      const frame: IAutoMovieHumanoidSurfaces.IFrame = left
        ? helped.body.surfaces.regions.palmLeft
        : helped.body.surfaces.regions.palmRight;
      const take: IAutoMovieVector3 =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          frame,
        )(helped.bones[AutoMovieEngineBoneIndex[frame.bone]]!);
      const goal: ReturnType<
        typeof AutoMovieEngineCompositionPose.prepareMutualGoal
      > = AutoMovieEngineCompositionPose.prepareMutualGoal({
        a: reach(helped),
        b: reach(helper),
      });
      return {
        take,
        seat: goal(shoulder(sitting), hold).point,
        lift: goal(
          shoulder(prepareSquat(helped.body, entry)(sitting)),
          hold,
        ).point,
      };
    },
  };
}

/*
 * A role's actual entry or its neutral stance when no full posture was
 * supplied.
 */
function posture(
  role: IAutoMovieMotionMeetingRole,
): IAutoMovieMotionHumanPosture {
  return (
    role.entry?.posture ?? {
      ...role.posture,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }
  );
}

/*
 * Lower or rise about the foot locations established in the preceding stance.
 */
function prepareSquat(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
): (from: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const floor: (from: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] =
    prepareSupportContactOnFloors(body, ["leftFoot", "rightFoot"]);
  const lowered: ReturnType<typeof prepareSupportKeyPreferred> =
    prepareSupportKeyPreferred(body, base, {
      contacts: [
        { part: "leftFoot", kind: "bear" },
        { part: "rightFoot", kind: "bear" },
      ],
      prefer: GET_UP_POSES_POSES.squat,
    });
  return (from: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
    const [left, right]: IAutoMovieVector3[] = floor(from);
    return lowered(
      from,
      (
        contact: IAutoMovieMotionHumanSupport.IContact,
      ): IAutoMovieVector3 | null =>
        contact.part === "leftFoot" ? left! : right!,
    );
  };
}

/*
 * One posed shoulder.
 */
function prepareShoulder(
  body: IAutoMovieMotionHumanBody,
  left: boolean,
): (at: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = left ? "leftUpperArm" : "rightUpperArm";
  const slot: number = AutoMovieEngineBoneIndex[bone];
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    bone,
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (at: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    bones(resolve(at).pose)[slot]!.worldPosition;
}

/*
 * A role's right-angle working reach and its full arm length in metres.
 */
function reach({
  body,
}: IAutoMovieMotionMeetingRole): Omit<
  IAutoMovieResolveMutualGoal.ISide,
  "shoulder"
> {
  const { upperArm, forearm }: IAutoMovieMotionHumanBody["measure"] =
    body.measure;
  return {
    reach: Math.hypot(upperArm, forearm),
    limit: upperArm + forearm,
  };
}

/*
 * The authored phase has a shared grip only while the hand is holding.
 */
type GripPoint = IAutoMovieVector3 | undefined;

/*
 * Find a partner's grip at a whole or fractional phase index.
 */
type GripReader = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => (phase: number) => GripPoint;

/*
 * Ordinary support has no shared grip reader.
 */
type OptionalGripReader = GripReader | undefined;

/*
 * Lowered and rising keys of the holding hand.
 */
type Phase = "take" | "seat" | "lift";

/*
 * Seconds per key, one equal part of the measured young adult floor rise.
 * Returns: A stance's share in seconds.
 */
export function supportAssistStep(): number {
  return GET_UP_POSES_SECONDS / (SUPPORT_ASSIST_CONTACTS.length + 1);
}
