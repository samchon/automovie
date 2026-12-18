import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanJointRom } from "../../body-kinematics/prepareHumanJointRom";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { syntheticHumanPlan } from "../../test/motions/synthetic/syntheticHumanPlan";
import { prepareMeetingPose } from "./prepareMeetingPose";

describe("prepareMeetingPose", async () => {
  const [tall, small]: readonly IAutoMovieMotionHumanBody[] = await Promise.all(
    [humanFixtureBody("m-average"), humanFixtureBody("f-small")],
  );
  const lead: IAutoMovieMotionHumanMeeting.IMeshKey = key(tall!, -0.35, 0);
  const follow: IAutoMovieMotionHumanMeeting.IMeshKey = key(tall!, 0.35, 180);
  const pair: IDeclared = {
    roles: [
      { name: "lead", subject: "ada" },
      { name: "follow", subject: "ben" },
    ],
    frame: FRAME,
    pose: { lead, follow },
    contacts: [
      {
        a: { role: "lead", bone: "rightHand" },
        b: { role: "follow", bone: "leftHand" },
      },
    ],
  };

  test("performers of the reference bodies keep the key pose in its frame", () => {
    const shown: readonly Shown[] = perform(pair, [tall!, tall!]);
    for (const t of HELD)
      [lead, follow].forEach(({ bones }, role: number): void => {
        for (const bone of JOINTS) {
          const expected: IAutoMovieVector3 =
            AutoMovieCoreRigidTransform.preparePoint(FRAME.transform)(
              place(bones, bone),
            );
          near(place(shown[role]!(t), bone), expected, `${bone} of ${role}`);
        }
      });
  });

  test("other bodies keep the contact while each stays within its ranges", () => {
    for (const bodies of [
      [small!, tall!],
      [tall!, small!],
      [small!, small!],
    ]) {
      const shown: readonly Shown[] = perform(pair, bodies);
      const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        FRAME.transform.rotation,
        AutoMovieCoreVector3.subtract(
          place(lead.bones, "rightHand"),
          place(follow.bones, "leftHand"),
        ),
      );
      for (const t of HELD)
        near(
          AutoMovieCoreVector3.subtract(
            place(shown[0]!(t), "rightHand"),
            place(shown[1]!(t), "leftHand"),
          ),
          offset,
          `the contact at ${t} s`,
        );
    }
  });

  test("a joint the pose anchors stands at its point while its body changes", () => {
    const anchors: readonly IAutoMovieMotionHumanMeeting.IMeshAnchor[] = (
      ["lead", "follow"] as const
    ).flatMap((role) =>
      (["leftFoot", "rightFoot"] as const).map((bone) => ({
        role,
        bone,
        point: place(pair.pose[role]!.bones, bone),
      })),
    );
    const shown: readonly Shown[] = perform({ ...pair, anchors }, [
      small!,
      tall!,
    ]);
    for (const t of HELD)
      for (const { role, bone, point } of anchors)
        near(
          place(shown[role === "lead" ? 0 : 1]!(t), bone),
          AutoMovieCoreRigidTransform.preparePoint(FRAME.transform)(point),
          `${bone} of ${role} at ${t} s`,
        );
  });

  test("three performers close a ring of contacts at new offsets", () => {
    const third: IAutoMovieMotionHumanMeeting.IMeshKey = key(tall!, 0, 90, -0.6);
    const ring: IDeclared = {
      roles: [...pair.roles, { name: "third", subject: "cy" }],
      frame: FRAME,
      pose: { lead, follow, third },
      contacts: [
        {
          a: { role: "lead", bone: "rightHand" },
          b: { role: "follow", bone: "leftHand" },
          offset: { x: 0, y: 0.02, z: -0.05 },
        },
        {
          a: { role: "follow", bone: "rightHand" },
          b: { role: "third", bone: "leftHand" },
          offset: { x: 0, y: 0, z: 0.05 },
        },
        {
          a: { role: "third", bone: "rightHand" },
          b: { role: "lead", bone: "leftHand" },
          offset: { x: 0, y: 0, z: 0.05 },
        },
      ],
    };
    const shown: readonly Shown[] = perform(ring, [tall!, small!, tall!]);
    const names: readonly string[] = ring.roles.map(({ name }) => name);
    for (const { a, b, offset } of ring.contacts)
      near(
        AutoMovieCoreVector3.subtract(
          place(shown[names.indexOf(a.role)]!(HELD[0]!), a.bone),
          place(shown[names.indexOf(b.role)]!(HELD[0]!), b.bone),
        ),
        AutoMovieCoreQuaternion.rotateVector(FRAME.transform.rotation, offset!),
        `${a.role} and ${b.role}`,
      );
  });

  test("the body leaves from what it does beneath and returns to it", () => {
    const declared: IDeclared = { ...pair, end: "back" };
    const read: Shown = perform(declared, [tall!, tall!])[0]!;
    const still: Shown = show(scene(declared, [tall!, tall!], 0));
    for (const t of [0, END])
      for (const bone of JOINTS)
        near(place(read(t), bone), place(still(t), bone), `${bone} at ${t} s`);
  });

  test("a contact farther apart than both reach is refused by name and amount", () => {
    const declared: IDeclared = {
      ...pair,
      anchors: (["lead", "follow"] as const).map((role) => ({
        role,
        bone: "hips",
        point: {
          ...place(pair.pose[role]!.bones, "hips"),
          z: role === "lead" ? -2 : 2,
        },
      })),
    };
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(
      prepare(declared, [tall!, small!], 0),
    );
    assert.equal(finding.kind, "reach");
    assert.equal(finding.axis, "operands[2]");
    const violated = finding.value as readonly { path: string; amount: number }[];
    assert.ok(violated.some(({ amount }): boolean => amount > 0));
    assert.ok(
      violated.some(
        ({ path }): boolean => path === "operands[2].props.contacts[0]",
      ),
    );
  });

  test("a role, performer or joint that is missing or repeated is refused on its axis", () => {
    const named = (over: Partial<IDeclared>): string =>
      readMotionFinding(prepare({ ...pair, ...over }, [tall!, tall!], 0)).axis;
    assert.equal(
      named({ roles: [pair.roles[0]!, { name: "lead", subject: "ben" }] }),
      "operands[2].props.roles[1].name",
    );
    assert.equal(
      named({ roles: [pair.roles[0]!, { name: "follow", subject: "ada" }] }),
      "operands[2].props.roles[1].subject",
    );
    assert.equal(named({ pose: { lead } }), "operands[2].props.pose.follow");
    assert.equal(
      named({
        contacts: [
          {
            a: { role: "lead", bone: "leftHand" },
            b: { role: "lead", bone: "rightHand" },
          },
        ],
      }),
      "operands[2].props.contacts[0]",
    );
    assert.equal(
      named({
        contacts: [
          {
            a: { role: "lead", bone: "leftHand" },
            b: { role: "nobody", bone: "rightHand" },
          },
        ],
      }),
      "operands[2].props.contacts[0].b.role",
    );
    const point: IAutoMovieVector3 = place(lead.bones, "leftFoot");
    assert.equal(
      named({
        anchors: [
          { role: "lead", bone: "leftFoot", point },
          { role: "lead", bone: "leftFoot", point },
        ],
      }),
      "operands[2].props.anchors[1]",
    );
    assert.equal(
      named({
        anchors: [
          { role: "lead", bone: "leftFoot", point: { ...point, y: Infinity } },
        ],
      }),
      "operands[2].props.anchors[0].point.y",
    );
    assert.equal(
      named({
        contacts: [{ ...pair.contacts[0]!, offset: { x: NaN, y: 0, z: 0 } }],
      }),
      "operands[2].props.contacts[0].offset.x",
    );
  });
});

/** The contact tolerance, metres. */
const TOLERANCE: number = 1e-3;

/** The action's last second. */
const END: number = 2;

/** Seconds within the held pose. */
const HELD: readonly number[] = [0.8, 0.95, 1.1, 1.4];

/** The joints an observer compares. */
const JOINTS: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "chest",
  "head",
  "leftLowerArm",
  "rightLowerArm",
  "leftHand",
  "rightHand",
  "leftLowerLeg",
  "rightLowerLeg",
  "leftFoot",
  "rightFoot",
];

/** The pose's frame, a quarter turn and two metres off the origin. */
const FRAME: { type: "world"; transform: IAutoMovieRigidTransform } = {
  type: "world",
  transform: {
    position: { x: 2, y: 0, z: 1 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  },
};

type Instant = "start" | "end" | "come" | "hold" | "back";

type IDeclared = Omit<
  IAutoMovieMotionHumanMeeting.IMesh<Instant>,
  "role" | "start"
>;

/** The displayed bones at a second. */
type Shown = (t: number) => IAutoMovieResolvedBones;

/** A reference body standing at a place with both hands before it. */
function key(
  body: IAutoMovieMotionHumanBody,
  z: number,
  yaw: number,
  x: number = 0,
): IAutoMovieMotionHumanMeeting.IMeshKey {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x, y: 0, z }, yaw },
  );
  const { posture, pose }: IAutoMovieMotionHumanActionContext["entry"] =
    context.entry;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { bone, flexion, abduction, twist } of pose.joints)
    joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
  for (const side of ["left", "right"] as const) {
    joints[`${side}UpperArm`] = [35, 5, 0];
    joints[`${side}LowerArm`] = [70, 0, 0];
  }
  return {
    body,
    bones: motionActionContext.prepareDisplay(body)({
      ...posture,
      joints,
      limbs: {},
    }).bones,
  };
}

/** A role's own context, standing at its key pose's place. */
function scene(
  { roles, pose }: IDeclared,
  bodies: readonly IAutoMovieMotionHumanBody[],
  role: number,
): IAutoMovieMotionHumanActionContext {
  const stands = (i: number): { at: IAutoMovieVector3; yaw: number } => {
    const { worldPosition }: { worldPosition: IAutoMovieVector3 } =
      pose[roles[i]!.name]?.bones[AutoMovieCoreBoneIndex.hips] ?? {
        worldPosition: { x: 0, y: 0, z: 0 },
      };
    return {
      at: AutoMovieCoreRigidTransform.preparePoint(FRAME.transform)({
        ...worldPosition,
        y: 0,
      }),
      yaw: 90,
    };
  };
  return motionActionContext(
    bodies[role]!,
    {},
    {
      subject: roles[role]!.subject,
      ...stands(role),
      partners: roles.flatMap(({ subject }, i: number) =>
        i === role
          ? []
          : [
              {
                subject,
                body: bodies[i]!,
                plan: syntheticHumanPlan({
                  duration: END,
                  posture: motionActionContext(bodies[i]!, {}, stands(i)).entry
                    .posture,
                }),
              },
            ],
      ),
    },
  );
}

/** Prepare one role's part, reached at 0.8 s and held from there. */
function prepare(
  declared: IDeclared,
  bodies: readonly IAutoMovieMotionHumanBody[],
  role: number,
): ReturnType<typeof prepareMeetingPose> {
  const context: IAutoMovieMotionHumanActionContext = scene(
    declared,
    bodies,
    role,
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    prepareAuthoredHumanPhaseSequenceResult(context, {
      phases: [
        { name: "come", length: 0.8, fixed: true, event: false },
        { name: "hold", length: 0.6, fixed: true, event: false },
        { name: "back", length: 0.6, fixed: true, event: false },
      ],
    }),
  );
  return prepareMeetingPose(
    context,
    phases,
    { ...declared, role: declared.roles[role]!.name, start: "hold" },
    "operands[2]",
  );
}

/** What every role displays, each from its own part and within its ranges. */
function perform(
  declared: IDeclared,
  bodies: readonly IAutoMovieMotionHumanBody[],
): readonly Shown[] {
  return declared.roles.map((_: unknown, role: number): Shown => {
    const context: IAutoMovieMotionHumanActionContext = scene(
      declared,
      bodies,
      role,
    );
    return show(
      context,
      requireMotionValue(prepare(declared, bodies, role)),
    );
  });
}

/** The bones displayed with parts over the stance. */
function show(
  context: IAutoMovieMotionHumanActionContext,
  ...beneath: readonly IAutoMovieMotionHumanPreparedPart[]
): Shown {
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation({ ...context, beneath }, END);
  const display: ReturnType<typeof motionActionContext.prepareDisplay> =
    motionActionContext.prepareDisplay(context.body);
  const rom: ReturnType<typeof prepareHumanJointRom> = prepareHumanJointRom(
    context.body,
  );
  return (t: number): IAutoMovieResolvedBones => {
    const { pose, bones }: motionActionContext.IDisplay = display(
      requireMotionValue(observe(t)),
    );
    for (const { bone, flexion, abduction, twist } of pose.joints)
      assert.ok(
        rom(bone)([flexion ?? 0, abduction ?? 0, twist ?? 0]) < 0.05,
        `${bone} leaves its range at ${t} s`,
      );
    return bones;
  };
}

/** A bone's joint, world metres. */
function place(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieVector3 {
  return bones[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
}

/** Two places coincide within the contact tolerance. */
function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  what: string,
): void {
  const miss: number = AutoMovieCoreVector3.distance(actual, expected);
  assert.ok(miss < TOLERANCE, `${what} misses by ${miss} m`);
}
