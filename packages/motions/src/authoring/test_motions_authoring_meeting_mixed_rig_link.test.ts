import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStep,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins reciprocal linked walking for performers with different measured rigs.
 *
 * Scenarios:
 * 1. Both bodies keep their own ground paths and remain joined as their roots
 *    respond in proportion to the other body's mass.
 * 2. The follower uses the leader's ordered footfalls at the declared lag.
 * 3. A different opening foot refuses on the authored follower walk.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the independent gait geometry, retained palm contact and lagged schedule.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both displayed bodies through public prepare and playback, including sole sockets at the start and midpoint of each checked rocker.
 * @evidence contracts/development/testing.md#independent-expectations The independent native walks establish ankle positions; the two measured masses and the critically damped step response fix the expected root displacements.
 */
export async function test_motions_authoring_meeting_mixed_rig_link(): Promise<void> {
  const [leaderBody, followerBody] = await Promise.all([
    humanFixtureBody("m-average"),
    humanFixtureBody("f-small"),
  ]);
  const leader = motionActionContext(
    leaderBody,
    {},
    { subject: "leader", offset: 8 },
  );
  const leadingClock = AutoMovieMotionHumanPhases.sequence(leader, {
    phases: [
      { name: "settle", length: 0.5, fixed: true },
      { name: "walk", length: 3.5, fixed: true },
    ],
  });
  const distance: number = 0.8;
  const speed: number = 1.05;
  const followingStride: number = (leaderBody.measure.hipHeight / followerBody.measure.hipHeight) ** 0.75;
  const leadingWalk = AutoMovieMotionHumanStep.locomote(leader, {
    phases: leadingClock,
    mode: "walk",
    speed,
    lead: "right",
    path: [{ x: 0, y: 0, z: distance }],
    armSwing: 0,
    start: "walk",
    end: "end",
  });
  const raised: IAutoMovieMotionHumanPosture = {
    ...leader.entry.posture,
    joints: { leftLowerArm: [65, 0, 0] },
    limbs: {},
  };
  const leadingArm = AutoMovieMotionHumanPose.keys(leader, {
    phases: leadingClock,
    channels: ["leftArm"],
    keys: [
      { time: "start", posture: raised },
      { time: "end", posture: raised },
    ],
  });
  const plainLeader = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leadingClock,
    base: leadingWalk,
    parts: [leadingArm],
  });
  const plainLeaderAt = prepareMotion(leader, plainLeader);
  const leadDisplay = motionActionContext.prepareDisplay(leaderBody);
  const followDisplay = motionActionContext.prepareDisplay(followerBody);
  const openingLeader = plainLeaderAt(leadingClock.time("walk"));
  const target = palm(leaderBody, leadDisplay(openingLeader).bones, "left");
  const restFollower = motionActionContext(followerBody, {});
  const shoulder = followDisplay(
    restFollower.entry.posture,
  ).bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const side: number = Math.sign(target.x - openingLeader.root.x);
  const mark = {
    x: target.x - shoulder.x + side * 0.09,
    y: 0,
    z: target.z - shoulder.z + 0.025,
  };
  const follower = motionActionContext(
    followerBody,
    {},
    { subject: "follower", offset: 8.25, at: mark },
  );
  const followingClock = AutoMovieMotionHumanPhases.sequence(follower, {
    phases: [
      { name: "settle", length: 0.25, fixed: true },
      { name: "walk", length: 3.5, fixed: true },
    ],
  });
  // A shared speed and size-adjusted step scale give the two native walks the
  // same step period while their own measured stance and leg lengths differ.
  const gait = {
    phases: followingClock,
    mode: "walk",
    speed,
    stride: followingStride,
    path: [{ ...mark, z: mark.z + distance }],
    armSwing: 0,
    start: "walk",
    end: "end",
  } as const;
  const followingWalk = AutoMovieMotionHumanStep.locomote(follower, {
    ...gait,
    lead: "right",
  });
  const reaching: IAutoMovieMotionHumanPosture = {
    ...follower.entry.posture,
    joints: {
      ...follower.entry.posture.joints,
      rightUpperArm: [0, 25, 0],
      rightLowerArm: [45, 0, 0],
    },
  };
  const followingArm = AutoMovieMotionHumanPose.keys(follower, {
    phases: followingClock,
    channels: ["rightArm"],
    keys: [
      { time: "start", posture: reaching },
      { time: "end", posture: reaching },
    ],
  });
  const delay: number = 0.125;
  const preload: number = 0.008;
  const pairInput: IAutoMovieMotionHumanMeeting.ILinkPair<"start" | "settle" | "walk" | "end"> = {
    leader: {
      context: AutoMovieMotionHumanAuthoring.over(leader, [leadingArm]),
      phases: leadingClock,
      walk: leadingWalk,
    },
    follower: {
      context: AutoMovieMotionHumanAuthoring.over(follower, [followingArm]),
      phases: followingClock,
      start: "walk",
      end: "end",
      walk: followingWalk,
      holds: [
        {
          kind: "bear",
          effector: { type: "hand", side: "right" },
          on: { type: "site", site: "palmLeft" },
        },
      ],
    },
    compliance: { delay, frequency: 1, damping: 1 },
    restOffset: {
      x: follower.entry.posture.root.x - openingLeader.root.x + preload,
      y: 0,
      z: follower.entry.posture.root.z - openingLeader.root.z,
    },
  };
  const wrongFoot = AutoMovieMotionHumanStep.locomote(follower, {
    ...gait,
    lead: "left",
  });
  const mismatch = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanMeeting.prepareLinkPair({
      ...pairInput,
      follower: { ...pairInput.follower, walk: wrongFoot },
    }),
  );
  assert.equal(mismatch?.kind, "parameter");
  assert.equal(mismatch?.axis, "follower.walk");

  const pair = AutoMovieMotionHumanMeeting.prepareLinkPair(pairInput);
  const leaderMotion = AutoMovieMotionHumanAuthoring.prepare(leader, {
    phases: leadingClock,
    base: AutoMovieMotionHumanMeeting.link(leader, { pair }),
    parts: [],
  });
  const leaderAt = prepareMotion(leader, leaderMotion);
  const placedFollower = motionActionContext(
    followerBody,
    {},
    {
      subject: follower.subject,
      offset: follower.offset,
      posture: follower.entry.posture,
      pose: follower.entry.pose,
      partners: [
        {
          subject: leader.subject,
          body: leaderBody,
          plan: {
            end: leader.offset + leaderMotion.end,
            events: [],
            contacts: [],
            posture: (film: number): IAutoMovieMotionHumanPosture =>
              leaderAt(film - leader.offset),
          },
        },
      ],
    },
  );
  const followerMotion = AutoMovieMotionHumanAuthoring.prepare(placedFollower, {
    phases: followingClock,
    base: AutoMovieMotionHumanMeeting.link(placedFollower, { pair }),
    parts: [],
  });
  const followerAt = prepareMotion(placedFollower, followerMotion);
  const plainFollower = AutoMovieMotionHumanAuthoring.prepare(follower, {
    phases: followingClock,
    base: followingWalk,
    parts: [],
  });
  const plainFollowerAt = prepareMotion(follower, plainFollower);
  const leadingEvents = leaderMotion.events.filter(({ name }) =>
    /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  const followingEvents = followerMotion.events.filter(({ name }) =>
    /(?:ToeOff|HeelStrike)\d+$/.test(name),
  );
  assert.ok(leadingEvents.length > 0);
  assert.equal(followingEvents.length, leadingEvents.length);
  leadingEvents.forEach(({ name, time }, i) => {
    const follow = followingEvents[i]!;
    assert.equal(follow.name, name);
    assert.ok(
      nclose(follow.time + follower.offset, time + leader.offset + delay, 1e-9),
    );
  });

  const mass: number = leaderBody.measure.mass + followerBody.measure.mass;
  const { SITE, SLIP, REFINEMENT } = AutoMovieEngineFilmTolerance;
  for (const t of [1.05, 0.25, 1.3, 0.65, 2.4, 0.65]) {
    const leadTime: number = t + follower.offset - leader.offset;
    const nominalLead = plainLeaderAt(leadTime);
    const actualLead = leaderAt(leadTime);
    const nominalFollow = plainFollowerAt(t - delay);
    const actualFollow = followerAt(t);
    const s: number = 2 * Math.PI * (t - followingClock.time("walk"));
    const move: number = preload * (1 - (1 + s) * Math.exp(-s));
    assert.ok(
      nclose(
        actualLead.root.x - nominalLead.root.x,
        -move * followerBody.measure.mass / mass,
        REFINEMENT,
      ),
      `leader spring at ${t} s`,
    );
    assert.ok(
      nclose(
        actualFollow.root.x - nominalFollow.root.x,
        move * leaderBody.measure.mass / mass,
        REFINEMENT,
      ),
      `follower spring at ${t} s`,
    );
    const a = leadDisplay(actualLead).bones;
    const b = followDisplay(actualFollow).bones;
    const nativeA = leadDisplay(nominalLead).bones;
    const nativeB = followDisplay(nominalFollow).bones;
    assert.ok(
      vclose(palm(leaderBody, a, "left"), palm(followerBody, b, "right"), SITE),
      `joined palms at ${t} s`,
    );
    for (const bone of [
      AutoMovieEngineBoneIndex.leftFoot,
      AutoMovieEngineBoneIndex.rightFoot,
    ]) {
      assert.ok(
        vclose(a[bone]!.worldPosition, nativeA[bone]!.worldPosition, SLIP),
        `leader foot at ${t} s`,
      );
      assert.ok(
        vclose(b[bone]!.worldPosition, nativeB[bone]!.worldPosition, SLIP),
        `follower foot at ${t} s`,
      );
    }
  }
  for (const { context, motion, sample, display } of [
    { context: leader, motion: leaderMotion, sample: leaderAt, display: leadDisplay },
    { context: follower, motion: followerMotion, sample: followerAt, display: followDisplay },
  ]) for (const rocker of ["heel", "toe"] as const) {
    const foot = motion.contacts.find((contact) => contact.socket === rocker &&
      contact.start * motion.end > followingClock.time("walk") && contact.end > contact.start);
    assert.ok(
      foot?.support.kind === "ground",
      `${context.subject} ${rocker} contact`,
    );
    const footSide = foot.part === "leftFoot" ? "Left" : "Right";
    const socket = context.body.surfaces.sockets[`${rocker}${footSide}`];
    const points = [foot.start, (foot.start + foot.end) / 2].map((share) => {
      const bone = display(sample(share * motion.end)).bones[AutoMovieEngineBoneIndex[socket.bone]]!;
      return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
        socket.point,
      );
    });
    assert.ok(
      Math.abs(points[0]!.y) <= SLIP && vclose(points[0]!, points[1]!, SLIP),
      `${context.subject} stationary ${rocker}`,
    );
  }
}

function prepareMotion(context: IAutoMovieMotionHumanActionContext, motion: IAutoMovieMotionHumanPrepared): (time: number) => IAutoMovieMotionHumanPosture {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  const inputs = motion.inputs.map(({ target }) =>
    AutoMovieMotionHumanFrame.prepareSample(context, { target }),
  );
  return (time: number): IAutoMovieMotionHumanPosture =>
    read(
      time,
      inputs.map((sample) => sample(time)),
      undefined,
      context.entry.posture,
    );
}

function palm(body: IAutoMovieMotionHumanBody, bones: IAutoMovieResolvedBones, side: AutoMovieHumanSide): IAutoMovieVector3 {
  const bone = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
  const region = body.surfaces.regions[side === "left"
    ? "palmLeft"
    : "palmRight"];
  return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
    region.point,
  );
}
