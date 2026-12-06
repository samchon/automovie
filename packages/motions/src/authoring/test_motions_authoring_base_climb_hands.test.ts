import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBaseClimbHands,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Transfer the displayed support between two stationary overhead holds.
 *
 * Scenarios:
 * 1. Start on the right grip and finish one measured move on the left. Place
 *    the transfer between a nonzero lead-in and a terminal hold.
 * 2. Both grips meet the material sites at the transfer. The first remains
 *    fixed throughout the swing, and reverse reads give the same root.
 * 3. A missing first grip or a raised, nonlevel second hold refuses.
 */
export async function test_motions_authoring_base_climb_hands(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const posture: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: { x: 0, y: 1, z: 0 },
    joints: {
      ...standing.entry.posture.joints,
      // The raised bearing arm folds toward the centre line so the next
      // station also lies within reach of the other shoulder.
      rightUpperArm: [118, 18, 0],
      leftUpperArm: [108, 0, 0],
      rightLowerArm: [94, 0, 0],
      leftLowerArm: [75, 0, 0],
    },
    limbs: {},
  };
  const display = motionActionContext.prepareDisplay(body);
  const entry = display(posture).bones;
  const fixtureGrip = AutoMovieMotionHumanObject.prepareGrip(body, { side: "right" })(
    entry,
  );
  const spacing: IAutoMovieVector3 = { x: 0.22, y: 0, z: 0 };
  const first: IAutoMovieVector3 = fixtureGrip.position;
  const second: IAutoMovieVector3 = AutoMovieEngineVector3.add(first, spacing);
  const nextShoulder: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
    spacing,
  );
  const socket = body.surfaces.sockets.gripLeft.point;
  // On this level bar the left grip's local +Z points along world +X.
  // A quarter-turn about +Y maps its wrist-to-socket offset to (z, y, -x).
  const nextWrist: IAutoMovieVector3 = {
    x: second.x - socket.z,
    y: second.y - socket.y,
    z: second.z + socket.x,
  };
  assert.ok(
    AutoMovieEngineVector3.distance(nextShoulder, nextWrist) <
      body.measure.upperArm + body.measure.forearm,
    "the terminal wrist lies within the opposite shoulder's reach",
  );
  const rail: IAutoMovieMotionHumanProp = {
    subject: "bars",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {
      first: { point: first, normal: { x: 0, y: 1, z: 0 } },
      second: { point: second, normal: { x: 0, y: 1, z: 0 } },
      raised: {
        point: { ...second, y: second.y + 0.1 },
        normal: { x: 0, y: 1, z: 0 },
      },
    },
    fixed: true,
  };
  const hanging = motionActionContext(
    body,
    {},
    {
      posture,
      offset: 2,
      base: { kind: "hanging" },
      props: [rail],
      supports: [],
    },
  );
  const previous: IAutoMovieMotionHumanPrepared = {
    end: 1,
    interrupts: {},
    tracks: [],
    inputs: [],
    events: [],
    claims: [],
    defaults: [],
    variations: [],
    holds: [],
    wears: [],
    mounts: [],
    drives: [],
    launches: [],
    cues: [],
    weapons: [],
    limits: [],
    forces: [],
    flights: 0,
    ends: { kind: "hanging" },
    contacts: [
      {
        part: "rightHand",
        kind: "grip",
        start: 0,
        end: 1,
        support: {
          kind: "prop",
          subject: "bars",
          point: "first",
          carries: false,
        },
      },
    ],
  };
  const context: typeof hanging = {
    ...hanging,
    entry: {
      ...hanging.entry,
      from: {
        name: "climbLadder",
        family: "climbLadder",
        params: {},
        motion: previous,
        offset: 1,
        share: 1,
      },
    },
  };
  const route: IAutoMovieMotionHumanBaseClimbHands = {
    type: "hands",
    holds: [
      { type: "site", entity: "bars", site: "first" },
      { type: "site", entity: "bars", site: "second" },
    ],
  };
  const measured = AutoMovieMotionHumanBase.measureClimb(context, { route });
  assert.ok(measured.success, measured.success ? undefined : measured.reason);
  assert.equal(measured.moves, 1);
  const lead: number = 0.2;
  const course: number = 1.25 * measured.duration;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "begin", length: lead, fixed: true, event: false },
      { name: "transfer", length: course, fixed: true, event: false },
      { name: "settle", length: 0.2, fixed: true, event: false },
    ],
  });
  const put = { route, phases, start: "transfer", end: "settle" } as const;
  const part = AutoMovieMotionHumanBase.climb(context, put);
  const transfer: number = lead + course;
  assert.equal(part.ends?.kind, "hanging");
  assert.ok(
    nclose(
      part.events.find(({ name }) => name === "release1")!.time,
      transfer,
      1e-9,
    ),
  );
  assert.ok(
    nclose(
      part.events.find(({ name }) => name === "grasp2")!.time,
      transfer,
      1e-9,
    ),
  );
  assert.deepEqual(
    part.contacts.map(({ part: side, support }) => [
      side,
      support.kind === "prop" && support.point,
    ]),
    [
      ["rightHand", "first"],
      ["leftHand", "second"],
    ],
  );
  const [outgoing, incoming] = part.contacts;
  assert.ok(nclose(outgoing!.end * phases.end, transfer, 1e-9));
  assert.ok(nclose(incoming!.start * phases.end, transfer, 1e-9));
  assert.equal(outgoing!.start, 0);
  assert.equal(incoming!.end, 1);

  const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    context,
    { phases, base: part, parts: [] },
  );
  const readPose = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const read = (t: number): IAutoMovieMotionHumanPosture =>
    readPose(t, [], undefined, context.entry.posture);
  const grip = (side: AutoMovieHumanSide, t: number): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanObject.prepareGrip(body, { side })(
      display(read(t)).bones,
    );
  const mid: number = lead + course / 2;
  const firstRead: IAutoMovieMotionHumanPosture = read(mid);
  const terminal: IAutoMovieMotionHumanPosture = read(transfer);
  assert.ok(vclose(read(lead).root, posture.root, 1e-9));
  assert.ok(
    vclose(
      terminal.root,
      AutoMovieEngineVector3.add(posture.root, spacing),
      1e-9,
    ),
  );
  assert.ok(firstRead.root.y < terminal.root.y);
  assert.ok(
    vclose(
      grip("right", mid).position,
      first,
      AutoMovieEngineFilmTolerance.SITE,
    ),
  );
  assert.ok(
    vclose(
      grip("left", transfer).position,
      second,
      AutoMovieEngineFilmTolerance.SITE,
    ),
  );
  assert.ok(vclose(read(mid).root, firstRead.root, 1e-9));
  assert.ok(
    AutoMovieEngineQuaternion.angle(grip("right", lead).rotation, fixtureGrip.rotation) <=
      AutoMovieEngineFilmTolerance.SITE_ATTITUDE * AutoMovieEngineQuaternion.DEG2RAD,
  );

  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.climb(hanging, put),
  );
  assert.equal(refusal?.axis, "route.holds[0]");
  const raised = AutoMovieMotionHumanBase.measureClimb(context, {
    route: {
      ...route,
      holds: [route.holds[0]!, { type: "site", entity: "bars", site: "raised" }],
    },
  });
  assert.ok(!raised.success);
  assert.equal(raised.axis, "route.holds[1]");
}
