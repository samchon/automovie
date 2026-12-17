import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanReachEffectorFrame } from "../reach-placement/prepareHumanReachEffectorFrame";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareRigid } from "./prepareRigid";

test("moving a held point by its grip preserves its pose and approach on a body socket", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const prop: IAutoMovieRigidTransform = {
    position: { x: 0.05, y: 0.8, z: 0.25 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(35),
  };
  const socket: IAutoMovieRigidTransform = {
    position: { x: 0.11, y: 0.83, z: 0.29 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-40),
  };
  // An attached object rides its gripping hand, even on a live target.
  const attached = AutoMovieCoreRigidTransform.prepareRelative(socket)(prop);
  for (const side of ["left", "right"] as const) {
    const targets: IAutoMovieMotionFrameTarget[] = [
      { type: "world", transform: prop },
      { type: "place", name: "carry", side },
      { type: "place", name: "hang", side },
      { type: "site", site: side === "left" ? "palmRight" : "palmLeft" },
      {
        type: "surfacePatch",
        of: { type: "site", site: side === "left" ? "palmRight" : "palmLeft" },
        placement: { type: "offset", up: 0, out: 0.01 },
      },
    ];
    for (const target of targets) for (const align of ["frame", "contact"] as const) {
      const held: IAutoMovieMotionHumanEffectorGoal = {
        effector: { type: "held", prop: "item" },
        target, align, track: "live",
        approach: { x: 0.6, y: 0, z: 0.8 },
        offset: {
          position: { x: 0.04, y: 0, z: -0.02 },
          rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(25),
        },
      };
      const grip = requireMotionValue(prepareRigid(context, {
        side, kind: "power", goal: held, prop, socket,
        hand: socket.rotation, open: {}, fingers: {},
      }, held, 0, 0));
      for (const back of [0, 0.12]) {
        const read = (goal: IAutoMovieMotionHumanEffectorGoal) =>
          prepareHumanReachEffectorFrame(context, {
            goal, side, shape: "relaxed", uses: [], variations: [],
            opening: 0, contact: 1, back,
          });
        const original = read(held);
        const translated = read({ ...grip, effector: { ...grip.effector } });
        for (const time of [1, 0, 1]) {
          const entry = context.entry.posture;
          const posture = { ...entry, root: { ...entry.root, x: entry.root.x + 0.2 * time } };
          const expected = original(posture, time);
          const actual = AutoMovieCoreRigidTransform.prepareCompose(translated(posture, time))(attached);
          assert.ok(AutoMovieCoreVector3.distance(actual.position, expected.position) < 1e-9);
          assert.ok(AutoMovieCoreQuaternion.angle(actual.rotation, expected.rotation) < 1e-6);
        }
      }
    }
  }
});

test("a palm patch translates the contact without changing either performer's tangent", async () => {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {}).entry.posture;
  const context = motionActionContext(body, {}, {
    partners: [{
      subject: "other", body,
      plan: { end: 2, contacts: [], events: [], posture: () => standing },
    }],
  });
  for (const side of ["left", "right"] as const) {
    const read = (target: IAutoMovieMotionFrameTarget) =>
      prepareHumanReachEffectorFrame(context, {
        goal: {
          effector: { type: "hand", side, surface: "palm" },
          target, align: "contact", track: "live", delay: 0,
        },
        side, shape: "relaxed", uses: [], variations: [], opening: 0, contact: 1, back: 0,
      })(standing, 1);
    for (const entity of [undefined, "other"]) {
      const of: IAutoMovieMotionFrameTarget = {
        type: "site", site: side === "left" ? "palmRight" : "palmLeft",
        ...(entity === undefined ? {} : { entity }),
      };
      const direct = read(of);
      for (const out of [0, 0.01]) {
        const patch = read({ type: "surfacePatch", of, placement: { type: "offset", up: 0, out } });
        assert.ok(Math.abs(AutoMovieCoreVector3.distance(patch.position, direct.position) - out) < 1e-9);
        const turn = AutoMovieCoreQuaternion.angle(patch.rotation, direct.rotation);
        assert.ok(turn < 1e-6, `${side} palm turned ${turn * 180 / Math.PI} degrees`);
      }
    }
  }
});
