import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanEvaluator } from "../../index";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { checkWatch } from "./checkWatch";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";

describe("checkWatch", () => {
  test("presents the left wrist through the reading hold and returns to the entry pose", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(checkWatch(context));

    assert.equal(motion.decisive, "atWatch");
    const arrival: IAutoMovieMotionEvent | undefined = motion.events.find(
      (event): boolean => event.name === "atWatch",
    );
    const taskEnd: IAutoMovieMotionEvent | undefined = motion.events.find(
      (event): boolean => event.name === "taskEnd",
    );
    const release: IAutoMovieMotionEvent | undefined = motion.events.find(
      (event): boolean => event.name === "relax",
    );
    assert.ok(arrival && taskEnd && release);
    assert.ok(0 < arrival.time && arrival.time < taskEnd.time);
    assert.ok(Math.abs(release.time - taskEnd.time - 1.5) < 1e-9);
    assert.ok(release.time < motion.end);
    assert.deepEqual(motion.holds, []);
    assert.ok(
      motion.contacts.every(
        (contact): boolean =>
          contact.part === "leftFoot" || contact.part === "rightFoot",
      ),
    );

    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display: ReturnType<typeof motionActionContext.prepareDisplay> =
      motionActionContext.prepareDisplay(body);
    function bones(seconds: number): IAutoMovieResolvedBones {
      return display(read(seconds, [], undefined, context.entry.posture)).bones;
    }
    const opening: IAutoMovieResolvedBones = bones(0);
    const held: IAutoMovieResolvedBones = bones((taskEnd.time + release.time) / 2);
    const wrist: IAutoMovieResolvedBone =
      held[AutoMovieCoreBoneIndex.leftHand]!;
    const eyes: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.add(
        held[AutoMovieCoreBoneIndex.leftEye]!.worldPosition,
        held[AutoMovieCoreBoneIndex.rightEye]!.worldPosition,
      ),
      0.5,
    );
    const toEyes: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      eyes,
      wrist.worldPosition,
    );
    const palm: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      wrist.worldRotation,
      body.surfaces.sockets.palmLeft.normal,
    );
    const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      held[AutoMovieCoreBoneIndex.head]!.worldRotation,
      { x: 0, y: 0, z: 1 },
    );
    const pitch: number =
      (Math.atan2(-forward.y, Math.hypot(forward.x, forward.z)) * 180) / Math.PI;
    const viewingDistance: number = AutoMovieCoreVector3.length(toEyes);
    assert.ok(Math.abs(viewingDistance - 0.362) < 1e-6, `expected a 0.362 m reading distance, got ${viewingDistance} m`);
    assert.ok(
      AutoMovieCoreVector3.dot(palm, AutoMovieCoreVector3.normalize(toEyes)) <
        -0.999,
    );
    assert.ok(Math.abs(pitch - 35) < 1e-6);
    assert.deepEqual(
      held[AutoMovieCoreBoneIndex.rightHand],
      opening[AutoMovieCoreBoneIndex.rightHand],
    );
    for (const seconds of [arrival.time, release.time]) {
      assert.ok(
        AutoMovieCoreVector3.distance(
          bones(seconds)[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
          wrist.worldPosition,
        ) < 1e-6,
      );
    }

    assert.deepEqual(bones(motion.end), opening);
    assert.deepEqual(bones((taskEnd.time + release.time) / 2), held);
  });

  test("overlays only the glance's channels on a carrier and keeps atWatch once settled", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const carrier: IAutoMovieMotionHumanActionContext.ICarrier = {
      name: "walk",
      posture: (t: number) => ({
        ...context.entry.posture,
        root: { ...context.entry.posture.root, x: t },
      }),
      frame: (t: number) => ({
        transform: { position: { x: t, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { x: 1, y: 0, z: 0 },
        angularVelocity: still,
        acceleration: still,
      }),
    };
    const open: IAutoMovieMotionHumanActionContext = { ...context, carrier };
    for (const placed of [open, { ...open, settled: true as const }]) {
      const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(checkWatch(placed));
      assert.equal(motion.decisive, "atWatch");
      assert.equal(motion.overlay, true);
      const posture = motion.tracks.find((track) => track.type === "posture");
      assert.ok(posture?.type === "posture" && posture.over);
      // The wrist carries no contact window, yet the glance drives its arm.
      assert.ok(posture.channels.includes("leftArm") && posture.channels.includes("leftHand"));
      assert.ok(!posture.channels.includes("rightArm") && !posture.channels.includes("root"));
      assert.deepEqual(posture.driven.filter((channel) => channel.startsWith("left")), ["leftHand", "leftArm"]);
    }
  });

  test("refuses an occupied left hand before presenting the wrist", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { holds: { left: "bag" } },
    );

    const result: ReturnType<typeof checkWatch> = checkWatch(context);
    const error: ReturnType<typeof readMotionFinding> = readMotionFinding(result);
    assert.equal(result.value, null);
    assert.deepEqual([error.kind, error.axis, error.value], ["affordance", "hand", "bag"]);
  });
});
