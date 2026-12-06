import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionMeeting,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import {
  prepareStandPosture,
} from "../internal/locomotion/prepareStandPosture";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { syntheticHumanPlan } from "../../../../tooling/test-runner/src/support/motions/synthetic/syntheticHumanPlan";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * The joints the key pose records: the trunk, head and limbs, no digits or
 * face.
 */
const KEY_BONES: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightShoulder",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
]);

/** A bone of a body's skeleton. */
type Bone = IAutoMovieMotionHumanBody["skeleton"]["bones"][number];

/** The lead's right hand on the follower's left hand: the pose's one contact. */
const CONTACTS: readonly IAutoMovieMotionHumanMeeting.IMeshContact[] = [
  { a: "rightHand", b: "leftHand" },
];

/**
 * `AutoMovieMotionHumanMeeting.mesh` adapts a two-person key pose to the
 * meeting's performers: a performer of the reference body keeps the key pose,
 * carried by the meeting's frame; another body takes its own bone lengths while
 * the pose's contact keeps its key offset; every role reads one record; and
 * each documented fault is refused on its axis.
 *
 * The key pose stands an average man (`lead`) 0.35 m behind the meeting frame's
 * origin facing forward and an average woman (`follow`) 0.35 m ahead facing
 * back, the lead's right hand in contact with the follower's left.
 *
 * Scenarios:
 *
 * 1. With the reference bodies and the frame at (2, 0, 1) heading 90 degrees, each
 *    adapted joint is its key joint `(x, y, z)` at world `(2 + z, y, 1 - x)`,
 *    the hips do not shift, and each limb goal lies on its wrist or ankle, bent
 *    toward its elbow or knee.
 * 2. With the smallest woman leading and the largest man following, at the world
 *    origin heading 0, each bone between two key joints takes its target body's
 *    rest length and the lead's right hand stays at its key offset from the
 *    follower's left hand, both within 1 mm.
 * 3. The lead's law and the follower's law read the same record, and a second call
 *    returns it again exactly.
 * 4. Both roles one name, a role without a key pose, a contact on a joint the
 *    lead's or the follower's key pose lacks, and a meeting without the
 *    follower are each refused on their axis with one repair.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines key-pose adaptation by interaction mesh, frame placement, per-role records and refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Adapts a standing two-person key pose to the reference bodies and to the sweep's extremes from each performer's context, and submits each faulty input.
 * @evidence contracts/development/testing.md#independent-expectations A 90 degree heading carries local (x, y, z) to (2 + z, y, 1 - x) about origin (2, 0, 1); target bone lengths come from each body's rest joints; the contact offset is the key pose's own.
 */
export function test_motions_authoring_meeting_mesh(): void {
  const lead: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const follow: IAutoMovieMotionHumanBody = motionHumanBody("f-average");
  const pose: Record<string, IAutoMovieMotionHumanMeeting.IMeshKey> = {
    lead: key(lead, { x: 0, y: 0, z: -0.35 }, 0),
    follow: key(follow, { x: 0, y: 0, z: 0.35 }, 180),
  };

  // 1. The reference bodies keep the key pose, carried by the frame.
  const turned: IAutoMovieMotionHumanMeeting.IMeshed =
    AutoMovieMotionHumanMeeting.mesh(context("a", { a: lead, b: follow }), {
      meeting: meeting({ origin: { x: 2, y: 0, z: 1 }, yaw: 90 }),
      roles: ["lead", "follow"],
      pose,
      contacts: CONTACTS,
    });
  for (const role of ["lead", "follow"] as const) {
    const adapted: IAutoMovieMotionHumanMeeting.IMeshRole = turned.roles[role]!;
    TestValidator.predicate(
      `${role} keeps the key pose where the frame carries it`,
      [...KEY_BONES].every((bone: AutoMovieHumanoidBone): boolean => {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const keyBone: IAutoMovieResolvedBone | undefined = pose[role]!.bones[index];
        const position: IAutoMovieVector3 | undefined = adapted.joints[index];
        if (keyBone === undefined) return position === undefined;
        const local: IAutoMovieVector3 = keyBone.worldPosition;
        return (
          position !== undefined &&
          vclose(position, { x: 2 + local.z, y: local.y, z: 1 - local.x }, ROUNDING)
        );
      }) && vclose(adapted.shift, { x: 0, y: 0, z: 0 }, ROUNDING),
    );
    TestValidator.predicate(
      `${role}'s limb goals lie on its adapted joints`,
      vclose(
        adapted.limbs.rightArm!.point,
        adapted.joints[AutoMovieEngineBoneIndex.rightHand]!,
        0,
      ) &&
        vclose(
          adapted.limbs.rightArm!.bend,
          adapted.joints[AutoMovieEngineBoneIndex.rightLowerArm]!,
          0,
        ) &&
        vclose(
          adapted.limbs.leftLeg!.point,
          adapted.joints[AutoMovieEngineBoneIndex.leftFoot]!,
          0,
        ),
    );
  }

  // 2. Other bodies take their own bone lengths; the contact keeps its offset.
  const small: IAutoMovieMotionHumanBody = motionHumanBody("f-small");
  const large: IAutoMovieMotionHumanBody = motionHumanBody("m-large");
  const bodies: Readonly<Record<"a" | "b", IAutoMovieMotionHumanBody>> = {
    a: small,
    b: large,
  };
  const props: IAutoMovieMotionHumanMeeting.IMesh = {
    meeting: meeting({ origin: { x: 0, y: 0, z: 0 }, yaw: 0 }),
    roles: ["lead", "follow"],
    pose,
    contacts: CONTACTS,
  };
  const adapted: IAutoMovieMotionHumanMeeting.IMeshed =
    AutoMovieMotionHumanMeeting.mesh(context("a", bodies), props);
  for (const [role, body] of [
    ["lead", small],
    ["follow", large],
  ] as const) {
    const joints: IAutoMovieMotionHumanMeeting.IMeshRole["joints"] =
      adapted.roles[role]!.joints;
    TestValidator.predicate(
      `${role} takes its own bone lengths`,
      body.skeleton.bones
        .filter(
          (bone: Bone): boolean =>
            bone.parent !== null &&
            KEY_BONES.has(bone.bone) &&
            KEY_BONES.has(bone.parent),
        )
        .every(
          (bone: Bone): boolean =>
            Math.abs(
              AutoMovieEngineVector3.distance(
                joints[AutoMovieEngineBoneIndex[bone.bone]]!,
                joints[AutoMovieEngineBoneIndex[bone.parent!]]!,
              ) -
                AutoMovieEngineVector3.distance(
                  body.rest[AutoMovieEngineBoneIndex[bone.bone]]!,
                  body.rest[AutoMovieEngineBoneIndex[bone.parent!]]!,
                ),
            ) <= LENGTH,
        ),
    );
  }
  TestValidator.predicate(
    "the contact keeps its key offset",
    vclose(
      AutoMovieEngineVector3.subtract(
        adapted.roles.lead!.joints[AutoMovieEngineBoneIndex.rightHand]!,
        adapted.roles.follow!.joints[AutoMovieEngineBoneIndex.leftHand]!,
      ),
      AutoMovieEngineVector3.subtract(
        pose.lead!.bones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        pose.follow!.bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      ),
      LENGTH,
    ),
  );

  // 3. Every role reads one record, again on every call.
  TestValidator.predicate(
    "the follower's law reads the lead's record",
    same(
      adapted,
      AutoMovieMotionHumanMeeting.mesh(context("b", bodies), props),
    ),
  );
  TestValidator.predicate(
    "a second call returns the same record",
    same(
      adapted,
      AutoMovieMotionHumanMeeting.mesh(context("a", bodies), props),
    ),
  );

  // 4. Refusals.
  const a: IAutoMovieMotionHumanActionContext = context("a", bodies);
  for (const [title, kind, axis, faulty] of [
    [
      "both roles one",
      "parameter",
      "roles",
      { ...props, roles: ["lead", "lead"] },
    ],
    [
      "a role without a key pose",
      "parameter",
      "pose.follow",
      { ...props, pose: { lead: pose.lead! } },
    ],
    [
      "a lead joint the key pose lacks",
      "parameter",
      "contacts[0].a",
      { ...props, contacts: [{ a: "jaw", b: "leftHand" }] },
    ],
    [
      "a follower joint the key pose lacks",
      "parameter",
      "contacts[0].b",
      { ...props, contacts: [{ a: "rightHand", b: "leftEye" }] },
    ],
    [
      "a meeting without the follower",
      "participant",
      "roles[1]",
      {
        ...props,
        meeting: meeting(props.meeting.frame, [{ name: "lead", subject: "a" }]),
      },
    ],
  ] as const) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(() =>
      AutoMovieMotionHumanMeeting.mesh(
        a,
        faulty as IAutoMovieMotionHumanMeeting.IMesh,
      ),
    );
    TestValidator.predicate(
      `${title} is refused on its axis`,
      found !== null &&
        found.kind === kind &&
        found.axis === axis &&
        found.fix.length > 0 &&
        found.fix.split(". ").length === 1,
    );
  }
}

/** Where an adapted bone length and a kept contact offset must land, metres. */
const LENGTH: number = 1e-3;

/** The rounding a frame carry and an unchanged solve may leave, metres. */
const ROUNDING: number = 1e-6;

/**
 * One role's key pose: its quiet stance at a point and heading of the meeting
 * frame, resolved on its reference body.
 */
function key(
  body: IAutoMovieMotionHumanBody,
  at: IAutoMovieVector3,
  yaw: number,
): IAutoMovieMotionHumanMeeting.IMeshKey {
  const standing = prepareStandPosture(body)(at, yaw);
  const displayed = AutoMovieMotionHumanPosture.prepareDisplay(body)(standing);
  return {
    body,
    bones: body.poseResolution.prepareBones([...KEY_BONES]).map(displayed),
  };
}

/** A solid two-role meeting of `a` as `lead` and `b` as `follow`, at a frame. */
function meeting(
  frame: IAutoMovieMotionHumanFrame,
  roles: IAutoMovieMotionMeeting["roles"] = [
    { name: "lead", subject: "a" },
    { name: "follow", subject: "b" },
  ],
): IAutoMovieMotionMeeting {
  return {
    kind: "hold",
    frame,
    contacts: {},
    instants: { ready: 0, stroke: 0, relax: 0 },
    roles,
    solid: true,
  };
}

/** The context of one performer, the other read as a partner. */
function context(
  subject: "a" | "b",
  bodies: Readonly<Record<"a" | "b", IAutoMovieMotionHumanBody>>,
): IAutoMovieMotionHumanActionContext {
  const other: "a" | "b" = subject === "a" ? "b" : "a";
  return motionActionContext(
    bodies[subject],
    {},
    {
      subject,
      partners: [
        {
          subject: other,
          body: bodies[other],
          plan: syntheticHumanPlan({ duration: 1 }),
        },
      ],
    },
  );
}

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/** Whether two records hold the same joints, shifts and limb goals exactly. */
function same(
  x: IAutoMovieMotionHumanMeeting.IMeshed,
  y: IAutoMovieMotionHumanMeeting.IMeshed,
): boolean {
  return Object.keys(x.roles).every((role: string): boolean => {
    const p: IAutoMovieMotionHumanMeeting.IMeshRole = x.roles[role]!;
    const q: IAutoMovieMotionHumanMeeting.IMeshRole | undefined = y.roles[role];
    return (
      q !== undefined &&
      vclose(p.shift, q.shift, 0) &&
      [...KEY_BONES].every((bone: AutoMovieHumanoidBone): boolean => {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const first: IAutoMovieVector3 | undefined = p.joints[index];
        const second: IAutoMovieVector3 | undefined = q.joints[index];
        return first === undefined
          ? second === undefined
          : second !== undefined && vclose(first, second, 0);
      }) &&
      JSON.stringify(p.limbs) === JSON.stringify(q.limbs)
    );
  });
}
