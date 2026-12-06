import { AutoMovieArchetypeBar } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Exercise each performer of a one-hand exchange on the public commands.
 *
 * Scenarios:
 *
 * 1. A giver presents the same offset grip 6 cm ahead with the prop upright.
 *    Its window closes at release. A withdrawn offer keeps the entry hold.
 * 2. A receiver closes on the material site of a still offer with a fixed
 *    hold key. Closure at 0.6 s precedes release at 1.1 s and taking at 1.5 s.
 *    A decline writes no motion or custody.
 * 3. Refuse an overlap shorter than 0.1 s, a meeting off the contact key, a
 *    receiving hand already holding a prop, and an undeclared material site.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios state the spatial and temporal witnesses and adjacent refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the two custody commands through the package and displays the giver through the public evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Compares the prop's displayed attitude through its entry offset and reads grip windows against authored seconds.
 */
export async function test_motions_authoring_custody_give_receive(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entered: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const hand: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
    entered.entry.pose,
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const socket = body.surfaces.sockets.gripRight;
  const localSocket: IAutoMovieRigidTransform = {
    position: socket.point,
    rotation: AutoMovieEngineMath.quaternionFromBasis(
      AutoMovieEngineVector3.cross(socket.normal, socket.forward!),
      socket.normal,
      socket.forward!,
    ),
  };
  const wrist: IAutoMovieRigidTransform = {
    position: hand.worldPosition,
    rotation: hand.worldRotation,
  };
  const start: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(wrist)(localSocket);
  const offer: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(start.position, {
      x: 0,
      y: 0,
      z: 0.06,
    }),
    rotation: start.rotation,
  };
  const handle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "handle",
    AutoMovieArchetypeBar.create({ kind: "rail" }),
    { at: { x: 0, y: 0, z: 0.31 }, yaw: 0 },
  );
  const heldFrame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(start.position, {
      x: 0.03,
      y: 0,
      z: 0,
    }),
    rotation: IDENTITY,
  };
  const giver: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      subject: "giver",
      offset: 2,
      posture: entered.entry.posture,
      pose: entered.entry.pose,
      props: [{ ...handle, frame: heldFrame }],
      holds: { right: handle.subject },
    },
  );
  const receiver: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { subject: "receiver", offset: 2, props: [handle] },
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock(giver, 0.5);
  const receiving: IAutoMovieMotionHumanPhases<Instant> = clock(receiver, 0.5);
  const shared: IAutoMovieMotionHumanMeeting.IShared = meeting(
    offer,
    handle.frame,
  );
  const transfer: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.give(giver, {
      phases,
      side: "right",
      meeting: shared,
      orientation: "upright",
    });
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    giver,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(giver, { phases }),
      parts: [transfer],
    },
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const inputs = plan.inputs.map(({ target, delay }) =>
    AutoMovieMotionHumanFrame.prepareSample(giver, {
      target,
      ...(delay === undefined ? {} : { delay }),
    }),
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const attachment: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(wrist)(heldFrame);
  for (const t of [0.8, 0.19, 0.6, 0.8]) {
    const shown: IAutoMovieResolvedBone = body.poseResolution.resolveMap(
      display(
        read(
          t,
          inputs.map((input) => input(t)),
          undefined,
          giver.entry.posture,
        ),
      ),
    )[AutoMovieEngineBoneIndex.rightHand]!;
    const place: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
      AutoMovieEngineRigidTransform.prepareCompose({
        position: shown.worldPosition,
        rotation: shown.worldRotation,
      });
    const prop: IAutoMovieRigidTransform = place(attachment);
    TestValidator.predicate(
      "the attached prop stays level",
      vclose(
        AutoMovieEngineQuaternion.rotateVector(prop.rotation, UP),
        UP,
        0.001,
      ),
    );
    if (t >= 0.6)
      TestValidator.predicate("the offered prop keeps its rigid lateral offset", vclose(
        prop.position,
        AutoMovieEngineVector3.add(heldFrame.position, { x: 0, y: 0, z: 0.06 }),
        AutoMovieEngineFilmTolerance.SITE,
      ));
  }

  const taking: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.receive(receiver, {
      phases: receiving,
      side: "right",
      prop: handle.subject,
      site: "bar",
      meeting: shared,
      stages: [
        {
          type: "goal",
          start: "release",
          goal: {
            effector: { type: "held", prop: handle.subject },
            target: { type: "world", transform: handle.frame },
            align: "frame",
            track: "frozen",
          },
        },
      ],
    });
  TestValidator.predicate("the giver owns the grip up to release", transfer.contacts.some(
    (contact) => contact.kind === "grip" && contact.start === 0 &&
      near(contact.end * phases.end, 1.1),
  ));
  TestValidator.equals(
    "the giver leaves no continuing hold",
    transfer.holds.length,
    0,
  );
  TestValidator.predicate("the receiver owns an outgoing hold with closed digits",
    taking.holds[0]?.prop === handle.subject &&
    near(taking.holds[0].start * receiving.end, 0.6) &&
    Object.keys(taking.holds[0].fingers ?? {}).length > 0,
  );
  TestValidator.predicate("closure precedes release and taking",
    near(event(taking, "gripClosed"), 0.6) &&
    near(event(transfer, "release"), 1.1) &&
    near(event(taking, "taken"), 1.5),
  );

  const heldByGiver: IAutoMovieMotionHumanPropReader = {
    ...receiver.prop(handle.subject),
    holderAt: (): IAutoMovieMotionHumanPropReader.IHolder =>
      ({ subject: giver.subject, side: "right" }),
  };
  const recovered: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.seize(
      { ...receiver, prop: (): IAutoMovieMotionHumanPropReader => heldByGiver },
      {
        phases: receiving,
        prop: handle.subject,
        from: giver.subject,
        hand: "right",
        time: "contact",
      },
    );
  const prior: IAutoMovieMotionHumanPropReader = {
    ...heldByGiver,
    gripClosesAt: (subject: string, time: number): boolean =>
      subject === receiver.subject &&
      near(time, receiver.offset + recovered.holds[0]!.start * receiving.end),
  };
  const ceded: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.cede(
    { ...giver, prop: (): IAutoMovieMotionHumanPropReader => prior },
    { phases, prop: handle.subject, to: receiver.subject, time: "contact" },
  );
  TestValidator.predicate("a take and release meet without a custody overlap",
    recovered.holds.length === 1 && ceded.holds.length === 0 &&
    near(event(recovered, "taken"), receiving.time("contact")) &&
    near(event(ceded, "released"), phases.time("contact")) &&
    near(
      recovered.holds[0]!.start * receiving.end,
      ceded.contacts[0]!.end * phases.end,
    ),
  );
  const mismatched = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.cede(
      { ...giver, prop: (): IAutoMovieMotionHumanPropReader => prior },
      { phases, prop: handle.subject, to: receiver.subject, time: "release" },
    ),
  );
  TestValidator.predicate(
    "a release refuses an unmatched placed take",
    mismatched?.kind === "participant" && mismatched.axis === "to",
  );

  const withdrawn: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.give(giver, {
      phases,
      side: "right",
      meeting: shared,
      outcome: "withdraw",
    });
  TestValidator.predicate("the withdrawal leaves the existing grip in hand",
    withdrawn.holds[0]?.prop === handle.subject &&
    withdrawn.holds[0].start === 0 &&
    withdrawn.contacts.some((contact) => contact.kind === "grip" && contact.end === 1) &&
    !withdrawn.events.some(({ name }) => name === "release"),
  );
  const declined: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.receive(receiver, {
      phases: receiving,
      side: "right",
      meeting: shared,
      outcome: "decline",
    });
  TestValidator.predicate("the decline leaves the receiving hand still and empty",
    declined.tracks.length === 0 && declined.contacts.length === 0 &&
    declined.holds.length === 0 && declined.events.length === 0,
  );

  const early = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.give(giver, {
      phases: clock(giver, 0.099),
      side: "right",
      meeting: shared,
    }),
  );
  TestValidator.predicate("a release at 0.699 s is too early",
    early?.kind === "parameter" && early.axis === "phases" &&
    typeof early.value === "number" && near(early.value, 0.099),
  );
  const offClock = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.receive(receiver, {
      phases: receiving,
      side: "right",
      meeting: { ...shared, time: 0.601 },
    }),
  );
  TestValidator.predicate(
    "contact cannot leave the shared clock",
    offClock?.kind === "parameter" && offClock.axis === "phases",
  );
  const occupied = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.receive(giver, {
      phases,
      side: "right",
      meeting: shared,
      prop: handle.subject,
      site: "bar",
    }),
  );
  TestValidator.predicate(
    "the receiving hand must be free",
    occupied?.kind === "affordance" && occupied.axis === "side",
  );
  const missing = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.receive(receiver, {
      phases: receiving,
      side: "right",
      meeting: shared,
      prop: handle.subject,
      site: "absent",
    }),
  );
  TestValidator.predicate(
    "the grip must be a material site",
    missing?.kind === "affordance" && missing.axis === "site",
  );
}

type Instant = "start" | "approach" | "contact" | "release" | "end";

/** Place the offer and wait at exact authored seconds. */
function clock(
  context: IAutoMovieMotionHumanActionContext,
  dwell: number,
): IAutoMovieMotionHumanPhases<Instant> {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 0.6, fixed: true, event: false },
      { name: "contact", length: dwell, fixed: true, event: false },
      { name: "release", length: 0.4, fixed: true, event: false },
    ],
  });
}

/** Isolate custody from meeting placement with two pre-established roles. */
function meeting(
  giver: IAutoMovieRigidTransform,
  receiver: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanMeeting.IShared {
  return {
    meeting: {
      kind: "handover",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      contacts: { giver: giver.position, receiver: receiver.position },
      instants: { ready: 2.6, stroke: 2.6, relax: 3.1 },
      roles: [
        { name: "giver", subject: "giver" },
        { name: "receiver", subject: "receiver" },
      ],
      solid: true,
    },
    frames: { giver, receiver },
    time: 0.6,
  };
}

/** Read one event from the command that publishes it. */
function event(part: IAutoMovieMotionHumanPreparedPart, name: string): number {
  return part.events.find((event) => event.name === name)!.time;
}

/** Compare authored seconds within rounding error. */
function near(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-9;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const IDENTITY = AutoMovieEngineQuaternion.identity();
