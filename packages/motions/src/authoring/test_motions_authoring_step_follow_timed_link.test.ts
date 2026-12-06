import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins a linked follower's delayed foot plants and current hand contact.
 *
 * Scenarios:
 *
 * 1. A neutral wrist on the wider delayed walk exceeds its reach margin.
 * 2. At the closer stance, bending the elbow alone asks for a wrist
 *    attitude that misses the opening contact.
 * 3. The follower prepares an abducted, bent arm beside the leader. Its
 *    stance replays on the delayed clock while the hand holds the leader's
 *    present palm.
 * 4. Early release conflicts with the delayed closing foot plant.
 * 5. A prepared spring shifts both displayed walking roots reciprocally
 *    without changing the delayed footfalls, foot paths or joined hands.
 * 6. A compliant hold cannot release before those footfalls finish.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two clocks, retained hand contact and incompatible release.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the linked part through public authoring and compares displayed palm and root positions in shuffled order.
 * @evidence contracts/development/testing.md#independent-expectations The authored delay fixes the event offset, the opening marks fix the stance displacement, and the leader's present palm fixes the retained contact. The cosine rule at 30 degrees of elbow flexion sets the wrist limit.
 */
export async function test_motions_authoring_step_follow_timed_link(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const leader = motionActionContext(
    body,
    {},
    { subject: "leader", offset: 8 },
  );
  const leaderPhases = AutoMovieMotionHumanPhases.sequence(leader, {
    phases: [
      { name: "wait", length: 0.5, fixed: true },
      { name: "walk", length: 3, fixed: true },
    ],
  });
  const leaderBase = AutoMovieMotionHumanStep.locomote(leader, {
    phases: leaderPhases,
    mode: "walk",
    path: [{ x: 0, y: 0, z: 1.25 }],
    armSwing: 0,
    start: "walk",
    end: "end",
  });
  const raised: IAutoMovieMotionHumanPosture = {
    ...leader.entry.posture,
    joints: { leftLowerArm: [65, 0, 0] },
    limbs: {},
  };
  const arm = AutoMovieMotionHumanPose.keys(leader, {
    phases: leaderPhases,
    channels: ["leftArm"],
    keys: [
      { time: "start", posture: raised },
      { time: "end", posture: raised },
    ],
  });
  const leaderMotion = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leaderPhases,
    base: leaderBase,
    parts: [arm],
  });
  const placed: IAutoMovieMotionHumanPlacedAction = {
    subject: leader.subject,
    name: "walk",
    family: "walk",
    params: {},
    motion: leaderMotion,
    offset: leader.offset,
    entryTime: leader.offset,
    end: leader.offset + leaderMotion.end,
  };
  const readLeader = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    leaderMotion,
  );
  const display = motionActionContext.prepareDisplay(body);
  function leaderAt(t: number): IAutoMovieMotionHumanPosture {
    return readLeader(
      Math.min(t, leaderMotion.end - 1e-9),
      [],
      undefined,
      leader.entry.posture,
    );
  }
  function palm(at: IAutoMovieMotionHumanPosture, side: "left" | "right"): IAutoMovieVector3 {
    const bone = display(at).bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
    const region: "palmLeft" | "palmRight" = side === "left"
      ? "palmLeft"
      : "palmRight";
    return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
      body.surfaces.regions[region].point,
    );
  }
  const leaderOpening: IAutoMovieMotionHumanPosture = leaderAt(0.5);
  const target: IAutoMovieVector3 = palm(leaderOpening, "left");
  const restShoulder: IAutoMovieVector3 = display(leader.entry.posture)
    .bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const outside: number = Math.sign(target.x - leaderOpening.root.x);
  function followerAt(
    across: number,
    ahead: number,
  ): IAutoMovieMotionHumanActionContext {
    return motionActionContext(
      body,
      {},
      {
        subject: "follower",
        offset: 8.25,
        at: {
          x: target.x - restShoulder.x + outside * across,
          y: 0,
          z: target.z - restShoulder.z + ahead,
        },
        actions: { walk: placed },
        partners: [
          {
            subject: leader.subject,
            body,
            plan: {
              end: placed.end,
              events: [],
              contacts: [],
              posture: (film: number): IAutoMovieMotionHumanPosture =>
                leaderAt(film - leader.offset),
            },
          },
        ],
      },
    );
  }
  const follower: IAutoMovieMotionHumanActionContext = followerAt(0.09, 0.025);
  const delay: number = 0.125;
  const phases = AutoMovieMotionHumanPhases.sequence(follower, {
    phases: [
      { name: "wait", length: 0.25, fixed: true },
      { name: "link", length: 3, fixed: true },
      { name: "settle", length: 0.5, fixed: true },
    ],
  });
  const props = {
    phases,
    partner: leader.subject,
    anchor: "walk",
    delay,
    role: "follow",
    start: "link",
    holds: [
      {
        kind: "bear",
        effector: { type: "hand", side: "right" },
        on: { type: "site", site: "palmLeft" },
      },
    ],
  } as const;
  const beyond = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.link(followerAt(0.18, -0.12), props),
  );
  const { upperArm, forearm } = body.measure;
  const wristLimit: number = Math.sqrt(
    upperArm ** 2 +
      forearm ** 2 +
      2 * upperArm * forearm * Math.cos(Math.PI / 6),
  );
  TestValidator.predicate(
    "a neutral wrist on the wider walk exceeds the elbow's extension margin",
    beyond?.kind === "reach" && beyond.axis === "holds[0]" &&
      typeof beyond.value === "number" && beyond.value > wristLimit &&
      beyond.feasible?.kind === "range" && beyond.feasible.minimum === 0 &&
      beyond.feasible.maximum !== null &&
      nclose(beyond.feasible.maximum, wristLimit, 1e-9),
  );

  const bent: IAutoMovieMotionHumanPosture = {
    ...follower.entry.posture,
    joints: { ...follower.entry.posture.joints, rightLowerArm: [65, 0, 0] },
    limbs: {},
  };
  function approachAt(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPreparedPart {
    return AutoMovieMotionHumanPose.keys(follower, {
      phases,
      channels: ["rightArm"],
      keys: [
        { time: "start", posture },
        { time: "end", posture },
      ],
    });
  }
  const bentLink: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(follower, [approachAt(bent)]);
  const missed = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.link(bentLink, props),
  );
  const contactTolerance: number = 1e-6;
  TestValidator.predicate(
    "the elbow-only pose misses the opening contact with its authored wrist attitude",
    missed?.kind === "reach" &&
      missed.axis === "holds[0]" &&
      typeof missed.value === "number" &&
      missed.value > contactTolerance &&
      missed.feasible?.kind === "range" &&
      missed.feasible.maximum === contactTolerance &&
      missed.reason.includes(`at ${phases.time("link")} s`),
  );
  const approach: IAutoMovieMotionHumanPreparedPart = approachAt({
    ...bent,
    joints: {
      ...bent.joints,
      rightUpperArm: [0, 25, 0],
      rightLowerArm: [45, 0, 0],
    },
  });
  const linked = AutoMovieMotionHumanAuthoring.over(follower, [approach]);
  const part: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanMeeting.link(
    linked,
    props,
  );
  const base = AutoMovieMotionHumanBase.entered(follower, { phases });
  const motion = AutoMovieMotionHumanAuthoring.prepare(follower, {
    phases,
    base,
    parts: [approach, part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const frames = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(follower, { target }),
  );
  const marks: readonly IAutoMovieMotionEvent[] = leaderMotion.events.filter(
    ({ name }): boolean => /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  TestValidator.predicate("every displayed follower footfall keeps the authored lag",
    marks.length > 0 && marks.length === part.events.length &&
    marks.every(({ name, time }): boolean => part.events.some((event): boolean =>
      event.name === name && nclose(
        event.time + follower.offset, time + leader.offset + delay, 1e-9,
      ),
    )),
  );
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    follower.entry.posture.root,
    leaderOpening.root,
  );
  const footfalls: readonly number[] = marks.flatMap(({ time }): number[] => {
    const local: number = time + leader.offset - follower.offset;
    return [local, local + delay];
  });
  for (const t of [phases.time("link"), phases.end, ...footfalls]) {
    const at: IAutoMovieMotionHumanPosture = read(
      t,
      frames.map((frame) => frame(t)),
      undefined,
      follower.entry.posture,
    );
    TestValidator.predicate(
      `the displayed palms meet within the contact tolerance at the ${t} s key`,
      AutoMovieEngineVector3.distance(
        palm(at, "right"),
        palm(leaderAt(t + follower.offset - leader.offset), "left"),
      ) <= contactTolerance,
    );
  }
  for (const t of [2.4, 0.29, 1.4, 3.5, 0.42, phases.end, 1.4]) {
    const at: IAutoMovieMotionHumanPosture = read(
      t,
      frames.map((frame) => frame(t)),
      undefined,
      follower.entry.posture,
    );
    const leaderTime: number = t + follower.offset - leader.offset;
    const source: IAutoMovieMotionHumanPosture = leaderAt(
      Math.max(0.5, leaderTime - delay),
    );
    TestValidator.predicate(
      `the stance follows the delayed root at ${t} s`,
      vclose(
        at.root,
        AutoMovieEngineVector3.add(source.root, shift),
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
    TestValidator.predicate(
      `the palm stays on the current leader at ${t} s`,
      vclose(
        palm(at, "right"),
        palm(leaderAt(leaderTime), "left"),
        AutoMovieEngineFilmTolerance.SITE,
      ),
    );
  }
  const early = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.link(linked, { ...props, end: "settle" }),
  );
  TestValidator.predicate(
    "release must admit the delayed ending plant",
    early?.kind === "parameter" && early.axis === "end",
  );

  const leaderPairedClock = AutoMovieMotionHumanPhases.sequence(leader, {
    phases: [
      { name: "wait", length: 0.5, fixed: true },
      { name: "walk", length: 3, fixed: true },
      { name: "settle", length: 0.5, fixed: true },
    ],
  });
  const pairedWalk = AutoMovieMotionHumanStep.locomote(leader, {
    phases: leaderPairedClock,
    mode: "walk",
    path: [{ x: 0, y: 0, z: 1.25 }],
    armSwing: 0,
    start: "walk",
    end: "settle",
  });
  const pairedArm = AutoMovieMotionHumanPose.keys(leader, {
    phases: leaderPairedClock,
    channels: ["leftArm"],
    keys: [
      { time: "start", posture: raised },
      { time: "end", posture: raised },
    ],
  });
  const followerPairedClock = AutoMovieMotionHumanPhases.sequence(follower, {
    phases: [
      { name: "wait", length: 0.25, fixed: true },
      { name: "link", length: 0.25, fixed: true },
      { name: "releaseEarly", length: 2.75, fixed: true },
      { name: "settle", length: 0.5, fixed: true },
    ],
  });
  const preload: number = 0.012;
  const pairInput: IAutoMovieMotionHumanMeeting.ILinkPair<"wait" | "link" | "settle" | "releaseEarly" | "start" | "end"> = {
    leader: {
      context: AutoMovieMotionHumanAuthoring.over(leader, [pairedArm]),
      phases: leaderPairedClock,
      walk: pairedWalk,
    },
    follower: {
      context: linked,
      phases: followerPairedClock,
      start: "link",
      end: "end",
      holds: props.holds,
    },
    compliance: { delay, frequency: 1, damping: 1 },
    restOffset: { x: shift.x + preload, y: 0, z: shift.z },
  };
  const tooShort = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.prepareLinkPair({
      ...pairInput,
      follower: { ...pairInput.follower, end: "releaseEarly" },
    }),
  );
  TestValidator.predicate(
    "compliance refuses a hold shorter than its delayed gait",
    tooShort?.kind === "parameter" && tooShort.axis === "end",
  );

  const pair = AutoMovieMotionHumanMeeting.prepareLinkPair(pairInput);
  const coupledLeader = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leaderPairedClock,
    base: AutoMovieMotionHumanMeeting.link(leader, { pair }),
    parts: [],
  });
  const coupledLeaderRead = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    coupledLeader,
  );
  const nominalLeader = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leaderPairedClock,
    base: pairedWalk,
    parts: [pairedArm],
  });
  const nominalLeaderRead = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    nominalLeader,
  );
  const pairedContext = motionActionContext(
    body,
    {},
    {
      subject: follower.subject,
      offset: follower.offset,
      posture: follower.entry.posture,
      pose: follower.entry.pose,
      partners: [
        {
          subject: leader.subject,
          body,
          plan: {
            end: leader.offset + coupledLeader.end,
            events: [],
            contacts: [],
            posture: (film: number): IAutoMovieMotionHumanPosture =>
              coupledLeaderRead(
                film - leader.offset,
                [],
                undefined,
                leader.entry.posture,
              ),
          },
        },
      ],
    },
  );
  const coupledFollower = AutoMovieMotionHumanAuthoring.prepare(pairedContext, {
    phases: followerPairedClock,
    base: AutoMovieMotionHumanMeeting.link(pairedContext, { pair }),
    parts: [],
  });
  const coupledFollowerRead = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    coupledFollower,
  );
  const coupledFrames = coupledFollower.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(pairedContext, { target }),
  );
  function pairedFollowerAt(t: number): IAutoMovieMotionHumanPosture {
    return coupledFollowerRead(
      t,
      coupledFrames.map((sample) => sample(t)),
      undefined,
      follower.entry.posture,
    );
  }
  function pairedLeaderAt(t: number): IAutoMovieMotionHumanPosture {
    return coupledLeaderRead(t, [], undefined, leader.entry.posture);
  }
  const coupledMarks = coupledFollower.events.filter(({ name }) =>
    /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  TestValidator.predicate("compliance preserves every toe-off and heel-strike on the delayed clock",
    coupledMarks.length === marks.length && marks.every(({ name, time }) => coupledMarks.some((mark) =>
      name === mark.name && nclose(mark.time + follower.offset, time + leader.offset + delay, 1e-9),
    )),
  );
  const angular: number = 2 * Math.PI;
  for (const t of [1.4, 0.25, 0.9, 2.7, followerPairedClock.end, 1.4]) {
    const leadTime: number = t + follower.offset - leader.offset;
    const before = nominalLeaderRead(
      leadTime,
      [],
      undefined,
      leader.entry.posture,
    );
    const after = pairedLeaderAt(leadTime);
    const followerAtTime = pairedFollowerAt(t);
    const nominalFollow = nominalLeaderRead(
      Math.max(0.5, leadTime - delay),
      [],
      undefined,
      leader.entry.posture,
    );
    const s = angular * (t - followerPairedClock.time("link"));
    const expected = preload * (1 - (1 + s) * Math.exp(-s)) / 2;
    const first = after.root.x - before.root.x;
    const second = followerAtTime.root.x - nominalFollow.root.x - shift.x;
    TestValidator.predicate(`both walking roots carry their spring displacement at ${t} s`,
      nclose(first, -expected, AutoMovieEngineFilmTolerance.REFINEMENT) &&
      nclose(second, expected, AutoMovieEngineFilmTolerance.REFINEMENT) && nclose(first + second, 0, 1e-8),
    );
    TestValidator.predicate(
      `the coupled palms remain joined at ${t} s`,
      vclose(
        palm(followerAtTime, "right"),
        palm(after, "left"),
        AutoMovieEngineFilmTolerance.SITE,
      ),
    );
    const footError = (original: IAutoMovieMotionHumanPosture, coupled: IAutoMovieMotionHumanPosture, displacement: IAutoMovieVector3): boolean => {
      const originalBones = display(original).bones;
      const coupledBones = display(coupled).bones;
      return [AutoMovieEngineBoneIndex.leftFoot, AutoMovieEngineBoneIndex.rightFoot].every(
        (bone): boolean =>
          vclose(
            coupledBones[bone]!.worldPosition,
            AutoMovieEngineVector3.add(
              originalBones[bone]!.worldPosition,
              displacement,
            ),
            AutoMovieEngineFilmTolerance.SLIP,
          ),
      );
    };
    TestValidator.predicate(
      `the spring does not drag either performer's feet at ${t} s`,
      footError(before, after, { x: 0, y: 0, z: 0 }) && footError(nominalFollow, followerAtTime, shift),
    );
  }
  function floorRockers(
    role: string,
    motion: IAutoMovieMotionHumanPrepared,
    sample: (t: number) => IAutoMovieMotionHumanPosture,
  ): void {
    for (const socket of ["heel", "toe"] as const) {
      const plant = motion.contacts.find((contact) => contact.socket === socket &&
        contact.start > followerPairedClock.time("link") / motion.end && contact.end > contact.start);
      TestValidator.predicate(
        `${role} publishes a grounded ${socket} rocker while walking`,
        plant?.support.kind === "ground",
      );
      if (plant === undefined) continue;
      const side: "Left" | "Right" = plant.part === "leftFoot"
        ? "Left"
        : "Right";
      const local = body.surfaces.sockets[`${socket}${side}`];
      function pointAt(time: number): IAutoMovieVector3 {
        const bone = display(
          sample(time),
        ).bones[AutoMovieEngineBoneIndex[local.bone]]!;
        return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
          local.point,
        );
      }
      const opening = pointAt(plant.start * motion.end);
      const middle = pointAt((plant.start + plant.end) * motion.end / 2);
      TestValidator.predicate(`${role}'s displayed ${socket} stays on its floor point during the rocker`,
        Math.abs(middle.y) <= AutoMovieEngineFilmTolerance.SLIP &&
        vclose(opening, middle, AutoMovieEngineFilmTolerance.SLIP),
      );
    }
  }
  floorRockers(leader.subject, coupledLeader, pairedLeaderAt);
  floorRockers(follower.subject, coupledFollower, pairedFollowerAt);
}
