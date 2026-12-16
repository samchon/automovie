import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { handover } from "../../action-placement/prepare-pace-human-motion/handover";
import { results } from "../../action-placement/prepare-pace-human-motion/results";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepare } from "./prepare";

test("a low seat reuses the admitted descent but follows its new carrier in either time order", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const seat = {
    at: {
      x: 0,
      y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
      z: body.rest[AutoMovieCoreBoneIndex.leftFoot]!.z - 0.1,
    },
    yaw: 0,
    depth: 0.45,
    carrier: "platform",
  };
  function carrier(speed: number): IAutoMovieMotionHumanProp {
    return {
      subject: seat.carrier,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      motion(t: number): IAutoMovieRigidTransform {
        return { ...this.frame, position: { x: speed * t, y: 0, z: 0 } };
      },
    };
  }
  const first = handover(undefined);
  const original = requireMotionValue(prepare({
    ...motionActionContext(body, { seat }, { props: [carrier(0)] }),
    handover: first,
  }));
  const prior = results(first);
  const path = prior.seats?.[0]?.path;
  assert.ok(path?.scheduled);
  const next = handover(prior);
  const speed: number = -0.25;
  const moved = requireMotionValue(prepare({
    ...motionActionContext(body, { seat }, { props: [carrier(speed)] }),
    handover: next,
  }));
  assert.equal(results(next).seats?.[0]?.path, path);
  assert.deepEqual(moved.events, original.events);
  const fresh = requireMotionValue(prepare(
    motionActionContext(body, { seat }, { props: [carrier(speed)] }),
  ));
  assert.deepEqual(moved.events, fresh.events);
  assert.deepEqual(moved.contacts, fresh.contacts);
  const feet = moved.contacts.filter(({ part }) => part === "leftFoot" || part === "rightFoot");
  assert.equal(feet.length, 2);
  for (const foot of feet)
    assert.deepEqual(foot.support, { kind: "prop", subject: seat.carrier });
  const resolve = prepareResolveHumanPosture(body);
  for (const t of [original.end, 0, original.end / 2, original.end]) {
    const priorPose = original.posture(t);
    const actual = moved.posture(t);
    assert.ok(Math.abs(actual.root.x - priorPose.root.x - speed * t) < 1e-12);
    assert.deepEqual(actual.joints, priorPose.joints);
    assert.deepEqual(resolve(actual).pose, resolve(fresh.posture(t)).pose);
  }
});
