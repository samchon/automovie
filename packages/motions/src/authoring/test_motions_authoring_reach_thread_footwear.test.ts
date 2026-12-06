import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { footwearEntryFixture } from "../../../../tooling/test-runner/src/support/motions/authoring/footwearEntryFixture";

/**
 * Pin the seated exchange to the caller's clock and retain its two supports.
 *
 * Scenarios:
 * 1. Begin with the displayed fingers touching the rear pull's solid.
 *    Check the natural clock and extend approach and insertion independently.
 * 2. The heel moves from above the opening to its seat as custody changes.
 * 3. The pelvis and opposite foot keep their supports through insertion.
 * 4. Seeking through the prepared passage does not read the entry shoe again.
 *    The retreat starts on the hand pose at the custody transfer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describe the held entry, independently placed passage and supports that stay planted.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the timed passage on a seated entry and resolve the displayed bones and shoe displacement.
 * @evidence contracts/development/testing.md#independent-expectations The pull collider checks closure, the clock fixes custody transfer, and the aperture and heel seat define the displayed clearance.
 */
export async function test_motions_authoring_reach_thread_footwear(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { entry, shoe, held } = footwearEntryFixture(body);
  const input = {
    limb: "rightLeg",
    garment: shoe.subject,
    opening: "opening",
    held: { hand: "left", site: "hold" },
  } as const;
  for (const selected of [{ site: "heelLeft" }, {}])
    assert.throws(
      () =>
        AutoMovieMotionHumanReach.measureThread(
          { ...entry, entry: { ...entry.entry, holdSites: { left: selected } } },
          input,
        ),
      { kind: "parameter", axis: "site" },
    );
  assert.throws(
    () =>
      AutoMovieMotionHumanReach.measureThread(
        {
          ...entry,
          entry: {
            ...entry.entry,
            holds: { left: "other" },
            holdSites: { left: { site: "heelLeft" } },
          },
        },
        input,
      ),
    { kind: "affordance", axis: "prop" },
  );
  const expected = { opening: 1.796, clear: 2.3, end: 3.64 };
  const measured = AutoMovieMotionHumanReach.measureThread(entry, input);
  assert.ok(nclose(measured.opening, expected.opening));
  assert.ok(nclose(measured.clear, expected.clear));
  assert.ok(nclose(measured.end, expected.end));
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      {
        name: "approach",
        length: 1.2 * measured.opening,
        fixed: true,
        event: false,
      },
      {
        name: "insert",
        length: 1.4 * (measured.clear - measured.opening),
        fixed: true,
        event: false,
      },
      {
        name: "seated",
        length: measured.end - measured.clear,
        fixed: true,
        event: false,
      },
    ],
  });
  let entryFrames: number = 0;
  const settled: IAutoMovieMotionHumanActionContext = {
    ...entry,
    settled: true as const,
    prop: (subject): IAutoMovieMotionHumanPropReader => {
      const reader: IAutoMovieMotionHumanPropReader = entry.prop(subject);
      return {
        ...reader,
        frame: (second): IAutoMovieRigidTransform => {
          ++entryFrames;
          return reader.frame(second);
        },
      };
    },
  };
  const part = AutoMovieMotionHumanReach.thread(settled, {
    ...input,
    phases,
    times: { opening: "insert", clear: "seated" },
  });
  const opening: number = phases.time("insert");
  const clear: number = phases.time("seated");
  assert.equal(
    part.events.find(({ name }) => name === "opening")?.time,
    opening,
  );
  assert.equal(part.events.find(({ name }) => name === "clear")?.time, clear);
  assert.ok(nclose(part.wears[0]!.start * phases.end, clear));
  assert.equal(part.wears[0]!.bone, "rightFoot");
  assert.equal(part.wears[0]!.prop, shoe.subject);
  assert.ok(
    part.contacts.some(
      ({ kind, start, end }) => kind === "seat" && start === 0 && end === 1,
    ),
  );
  assert.ok(part.contacts.some(({ part, kind, start, end }) =>
    part === "leftFoot" && kind === "plant" && start === 0 && end === 1));

  const grip = part.contacts.find(({ kind, support }) =>
    kind === "grip" && support.kind === "prop" && support.subject === shoe.subject);
  assert.ok(grip?.inHand);
  assert.equal(grip.part, "leftHand");
  assert.equal(grip.start, 0);
  assert.ok(nclose(grip.end * phases.end, clear));
  const displacement = grip.inHand;
  const motion = AutoMovieMotionHumanAuthoring.prepare(settled, {
    phases,
    base: part,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const preparedFrames: number = entryFrames;
  assert.ok(preparedFrames > 0);
  const display = motionActionContext.prepareDisplay(body);
  const before = body.poseResolution.resolveMap(entry.entry.pose);
  const sockets = body.surfaces.sockets;
  const gripFrame = (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => ({
    position: socketPoint(sockets.gripLeft, bones),
    rotation: bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation,
  });
  const heldOffset = AutoMovieEngineRigidTransform.prepareRelative(gripFrame(before))(
    shoe.frame,
  );
  const sites = shoe.affordances!;
  const supports = [sockets.seat, sockets.heelLeft, sockets.ballLeft];
  const supported = supports.map((socket) => socketPoint(socket, before));
  const readBones = (time: number): IAutoMovieResolvedBones =>
    display(read(time, [], undefined, held)).bones;
  // Check both the heel and ball through the change of pelvic pitch and
  // while the other foot leaves the floor. The same seat socket must bear
  // throughout, including during the recovery after custody changes.
  const supportTimes: readonly number[] = [
    0,
    opening / 2,
    opening,
    (opening + clear) / 2,
    clear,
    (clear + phases.end) / 2,
    phases.end,
  ];
  for (const time of [phases.end, ...supportTimes, opening]) {
    const bones: IAutoMovieResolvedBones = readBones(time);
    for (const [i, socket] of supports.entries()) {
      const error: number = AutoMovieEngineVector3.distance(
        socketPoint(socket, bones),
        supported[i]!,
      );
      const within: boolean =
        error <= (i === 0 ? AutoMovieEngineFilmTolerance.SITE : AutoMovieEngineFilmTolerance.SLIP);
      let detail: string = "";
      if (!within && socket === sockets.heelLeft) {
        const track = motion.tracks.find(({ type }) => type === "posture");
        const open = track?.type === "posture" ? track.read(time) : undefined;
        const foot = (sample: IAutoMovieResolvedBones) => ({
          ankle: AutoMovieEngineRigidTransform.bone(
            sample[AutoMovieEngineBoneIndex.leftFoot]!,
          ),
          heel: socketPoint(sockets.heelLeft, sample),
          ball: socketPoint(sockets.ballLeft, sample),
        });
        detail = `\n${JSON.stringify({
          entered: foot(before),
          displayed: foot(bones),
          supportGoal: open?.limbs.leftLeg ?? null,
          cold: open === undefined ? null : foot(display(open).bones),
        })}`;
      }
      assert.ok(
        within,
        `${socket.bone} moved ${error} m off its support at ${time} s${detail}`,
      );
    }
  }
  const apertureHeight: number = sites.find(
    ({ id }) => id === "opening",
  )!.frame.translation.y;
  const heelSeatHeight: number = sites.find(
    ({ id }) => id === "wear",
  )!.frame.translation.y;
  for (const time of [opening, clear]) {
    const bones: IAutoMovieResolvedBones = readBones(time);
    const hand = gripFrame(bones);
    const shifted = AutoMovieEngineRigidTransform.prepareCompose(hand)(
      displacement(time / clear, hand),
    );
    const shell = AutoMovieEngineRigidTransform.prepareCompose(shifted)(
      heldOffset,
    );
    const heel = AutoMovieEngineRigidTransform.prepareRelative(shell)({
      position: socketPoint(sockets.heelRight, bones),
      rotation: shell.rotation,
    }).position;
    if (time === opening) assert.ok(heel.y > apertureHeight);
    else assert.ok(nclose(heel.y, heelSeatHeight, AutoMovieEngineFilmTolerance.SITE));
  }
  const release = gripFrame(readBones(clear));
  for (const time of [clear + 1e-6, clear - 1e-6]) {
    const hand = gripFrame(readBones(time));
    assert.ok(
      AutoMovieEngineVector3.distance(hand.position, release.position) <=
        AutoMovieEngineFilmTolerance.SITE,
    );
    assert.ok(
      AutoMovieEngineQuaternion.angle(hand.rotation, release.rotation) <=
        (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
    );
  }
  assert.equal(entryFrames, preparedFrames);
}

/** Resolve a body socket on the bone it rides. */
function socketPoint(
  socket: IAutoMovieHumanoidSurfaces.IFrame,
  bones: IAutoMovieResolvedBones,
): IAutoMovieVector3 {
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
    bones[AutoMovieEngineBoneIndex[socket.bone]]!,
  );
}
