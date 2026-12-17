import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareStandPosture,
} from "../locomotion/prepareStandPosture";
import {
  prepareSupportKeyHeels,
} from "./prepareSupportKeyHeels";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { motionHumanBody } from "../test/human/motionHumanBody";

/*
 * A foot set down anew under a stated stance posture holds that posture's
 * heading, which carries the stance's turn. A planted foot, or a step under a
 * stance without a stated posture, keeps the key before's heading.
 *
 * The defect: a stepped foot's heel target always kept the heel-to-toe offset
 * of the swing key, so a turning aided walk set its feet down unturned (the
 * stock cane walk's feet stayed within 6 degrees of straight ahead while its
 * stations turned the body 16 and 25 degrees).
 *
 * Scenarios:
 *
 * 1. The key before stands turned 40 degrees from the preferred quiet stance. A
 *    left-foot target 0.3 m from its toes is a new placement under a stated
 *    posture, and its heel goal lies off the target by the preferred stance's
 *    heel-to-toe offset.
 * 2. The same new placement without a stated posture keeps the turned key's
 *    offset.
 * 3. A target under the turned key's own left toes is planted. Its heel goal keeps
 *    that key's offset even under a stated posture, and that offset is the
 *    preferred one turned by the same 40 degrees.
 */
test("sets a new foot down on the stated stance heading and keeps a planted foot's heading", async () => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const preferred: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    origin,
    0,
  );
  const turned: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    origin,
    40,
  );
  const ahead: IAutoMovieVector3 = offset(body, preferred);
  const kept: IAutoMovieVector3 = offset(body, turned);
  const toes: IAutoMovieVector3 = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(turned).pose,
  )[AutoMovieCoreBoneIndex.leftToes]!.worldPosition;

  const stepped: IAutoMovieVector3 = { x: toes.x + 0.3, y: 0, z: toes.z };
  const landed: IAutoMovieVector3 = goal(
    body,
    turned,
    preferred,
    stepped,
    true,
  );
  assert.ok(nclose(landed.x - stepped.x, ahead.x) &&
      nclose(landed.z - stepped.z, ahead.z), "a new placement under a stated posture takes its heading");

  const carried: IAutoMovieVector3 = goal(
    body,
    turned,
    preferred,
    stepped,
    false,
  );
  assert.ok(nclose(carried.x - stepped.x, kept.x) &&
      nclose(carried.z - stepped.z, kept.z), "a new placement without a stated posture keeps the swing's heading");

  const planted: IAutoMovieVector3 = { x: toes.x, y: 0, z: toes.z };
  const held: IAutoMovieVector3 = goal(body, turned, preferred, planted, true);
  let preferredReads: number = 0;
  const unused: IAutoMovieMotionHumanPosture = {
    ...preferred,
    get root(): IAutoMovieVector3 {
      ++preferredReads;
      return preferred.root;
    },
  };
  const retained: IAutoMovieVector3 = goal(body, turned, unused, planted, false);
  assert.equal(preferredReads, 0);
  assert.ok(nclose(retained.x, held.x) && nclose(retained.z, held.z));
  assert.ok(nclose(held.x - planted.x, kept.x) &&
      nclose(held.z - planted.z, kept.z) &&
      nclose(Math.hypot(kept.x, kept.z), Math.hypot(ahead.x, ahead.z)) &&
      nclose(
        Math.abs(
          Math.atan2(
            ahead.z * kept.x - ahead.x * kept.z,
            ahead.x * kept.x + ahead.z * kept.z,
          ),
        ) *
          (180 / Math.PI),
        40,
      ), "a planted foot keeps its own heading, the preferred one turned 40 degrees");
});

test("an assisted rise keeps the material ball on the floor, a new step does not", () => {
  const body = motionHumanBody("m-average");
  const from = prepareStandPosture(body)({ x: 1, y: 0, z: -2 }, 37);
  const bones = body.poseResolution.resolveMap(prepareResolveHumanPosture(body)(from).pose);
  const toes = bones[AutoMovieCoreBoneIndex.leftToes]!.worldPosition;
  const socket = body.surfaces.sockets.ballLeft;
  const ball = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
    bones[AutoMovieCoreBoneIndex[socket.bone]]!,
  );
  const aim = prepareSupportKeyHeels(body, 10, true);
  const pins = (advance: number) => aim(from, from, [{
    contact: { part: "leftFoot", kind: "bear" },
    point: { x: toes.x, y: 0, z: toes.z + advance },
  }], true).filter(({ required }) => required);
  const fixed = pins(0);
  assert.equal(fixed.length, 1);
  assert.equal(fixed[0]!.bone, socket.bone);
  assert.deepEqual(fixed[0]!.point, socket.point);
  assert.deepEqual(fixed[0]!.axes, ["x", "y", "z"]);
  assert.ok(nclose(fixed[0]!.goal.x, ball.x) && nclose(fixed[0]!.goal.z, ball.z));
  assert.equal(fixed[0]!.goal.y, 0);
  assert.deepEqual(pins(0.3), []);
});

/** The left heel target's goal for one floor target and posture statement. */
function goal(
  body: IAutoMovieMotionHumanBody,
  from: IAutoMovieMotionHumanPosture,
  preferred: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  stated: boolean,
): IAutoMovieVector3 {
  const contact: IAutoMovieMotionHumanSupport.IContact = {
    part: "leftFoot",
    kind: "bear",
    target: { kind: "point", frame: "world", at: target },
  };
  const heels: IAutoMovieMotionHumanBodyFitTypes.ITarget[] =
    prepareSupportKeyHeels(body, 10)(
      from,
      preferred,
      [{ contact, point: target }],
      stated,
    );
  return heels[0]!.goal;
}

/** A posture's left heel socket relative to its left toes, world metres. */
function offset(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const bones = body.poseResolution.resolveMap(
    prepareResolveHumanPosture(body)(posture).pose,
  );
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets.heelLeft;
  const heel: IAutoMovieVector3 =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    )(bones[AutoMovieCoreBoneIndex[socket.bone]]!);
  const toes: IAutoMovieVector3 =
    bones[AutoMovieCoreBoneIndex.leftToes]!.worldPosition;
  return { x: heel.x - toes.x, y: heel.y - toes.y, z: heel.z - toes.z };
}
