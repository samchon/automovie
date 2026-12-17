import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { preparePlaceHumanArm } from "../arm-placement/preparePlaceHumanArm";
import { humanContactFreedomAcross } from "../contact-freedom/humanContactFreedomAcross";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { armTrajectoryReading as fixture } from "../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import type { IContext } from "./human-arm-trajectory-model/IContext";
import { prepareHumanArmSetup } from "./kinematics/prepareHumanArmSetup";
import { prepareHumanArmTrajectoryLinks } from "./kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanArmTrajectoryContactCircle } from "./prepareHumanArmTrajectoryContactCircle";

test("each direction shares the departure links only within one swivel search", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    prepareHumanArmSetup(motionHumanBody("m-average"), "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
    fixture.frame(setup, 0, [0, 1 / 64], 1 / 64);
  const centre: IAutoMovieVector3 = fixture.point(1);
  frame.shapes = [{
    bone: "head", part: 0, centre, radius: 1 / 32, shape: fixture.sphere(1 / 32),
    pose: { position: centre, rotation: AutoMovieCoreQuaternion.identity() },
  }];
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[] = [frame, { ...frame }];
  const context: IContext = fixture.context([setup], [frames], [0, 1], false);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const place: ReturnType<ReturnType<typeof preparePlaceHumanArm>> =
    preparePlaceHumanArm(setup, false)(frame);
  const contact: IAutoMovieVector3 = { x: 0.03, y: 0.08, z: 0.02 };
  function tip(at: IAutoMovieMotionHumanArmGeometry.IPlaced): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(at.wrist, AutoMovieCoreQuaternion.rotateVector(at.hand, contact));
  }
  const target: IAutoMovieMotionHumanArmGeometry.IPlaced = place(pose);
  const point: IAutoMovieVector3 = tip(target);
  const sites: number[] = [0, 0];
  const seen: WeakSet<IAutoMovieMotionHumanArmGeometry.IPlaced> = new WeakSet();
  context.linksOf = (arm: number, at: IAutoMovieMotionHumanArmGeometry.IFrame) => {
    const index: number = frames.indexOf(at);
    const links: ReturnType<typeof prepareHumanArmTrajectoryLinks> =
      prepareHumanArmTrajectoryLinks(context, arm, index);
    return (placed, colliders): ReturnType<typeof links> => {
      assert.ok(!seen.has(placed), "a pose already grouped its collider probes");
      seen.add(placed);
      sites[index] = sites[index]! + 1;
      return links(placed, colliders);
    };
  };
  for (const k of [1, 0]) {
    const from: number = 1 - k;
    context.sites[0]![k] = { point, contact, disc: 0, rotation: target.hand };
    const read: ReturnType<typeof prepareHumanArmTrajectoryContactCircle> =
      prepareHumanArmTrajectoryContactCircle(context, 0, k, from, undefined, false);
    for (const reference of [pose, [...pose.slice(0, 6), 10, ...pose.slice(7)], pose]) {
      sites.fill(0);
      const candidates: number[][] = read(reference);
      assert.ok(candidates.length >= 2);
      for (const q of candidates)
        assert.ok(AutoMovieCoreVector3.distance(tip(place(q)), point) < 0.001);
      assert.ok(sites[k]! >= candidates.length);
      assert.equal(sites[from], k === 1 ? 1 : 0);
    }
    // Compare every returned coordinate, including the sign of zero.
    // A repeated read must start with a fresh clamped-failure witness.
    const within = (q: readonly number[]): boolean =>
      Math.abs(q[0]! - pose[0]!) <= 15 && Math.abs(q[6]! - pose[6]!) <= 10;
    for (const nearest of [true, false]) {
      const late = prepareHumanArmTrajectoryContactCircle(context, 0, k, from, within, nearest);
      const early = prepareHumanArmTrajectoryContactCircle(context, 0, k, from, undefined, nearest);
      const expected = late(pose);
      assert.ok(expected.length > 0);
      assert.deepEqual(early(pose, within), expected);
      sites.fill(0);
      assert.deepEqual(early(pose, () => false), []);
      assert.deepEqual(sites, [0, 0]);
      assert.deepEqual(early(pose, within), expected);
    }
  }
});

test("a fixed contact scans both swivel circles without reclamping every distal joint", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const source: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  let upper: number = 0;
  let lower: number = 0;
  let hand: number = 0;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = {
    ...source,
    clamp(joint) {
      if (joint.bone === source.bones.upper) ++upper;
      if (joint.bone === source.bones.lower) ++lower;
      if (joint.bone === source.bones.hand) ++hand;
      return source.clamp(joint);
    },
  };
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(source, 0, []);
  const context: IContext = fixture.context([setup], [[frame, frame]], [0, 1], false);
  const pose: number[] = prepareEncodeHumanArm(source)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const place: ReturnType<ReturnType<typeof preparePlaceHumanArm>> =
    preparePlaceHumanArm(source, false)(frame);
  const contact: IAutoMovieVector3 = { x: 0.03, y: 0.08, z: 0.02 };
  function tip(at: IAutoMovieMotionHumanArmGeometry.IPlaced): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(at.wrist, AutoMovieCoreQuaternion.rotateVector(at.hand, contact));
  }
  const target: IAutoMovieMotionHumanArmGeometry.IPlaced = place(pose);
  const point: IAutoMovieVector3 = tip(target);
  context.sites[0]![1] = { point, contact, disc: 0, rotation: target.hand };
  const read: ReturnType<typeof prepareHumanArmTrajectoryContactCircle> =
    prepareHumanArmTrajectoryContactCircle(context, 0, 1, 0, undefined, false);
  upper = lower = hand = 0;
  const candidates: number[][] = read(pose);
  assert.ok(candidates.length >= 2);
  for (const q of candidates)
    assert.ok(AutoMovieCoreVector3.distance(tip(place(q)), point) < 0.001);
  // Only the wrist-targeted branch projects the distal joints at each
  // swivel. On the contact branch their local rotations are fixed.
  assert.ok(lower < upper && hand < upper, JSON.stringify({ upper, lower, hand }));
});

test("a tip can change inclination when every axial roll misses the wrist opening", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, []);
  const context: IContext = fixture.context([setup], [[frame]], [0], true);
  const place = preparePlaceHumanArm(setup, false)(frame);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const goal: IAutoMovieMotionHumanArmGeometry.IPlaced = place(pose);
  const prior: number[] = [...pose];
  prior[6] = 10;
  // A 10-degree bend moves a 10 cm lever perpendicular to the flexion
  // axis by over 17 mm. Rolling about that lever cannot undo the offset.
  const [axis] = humanContactFreedomAcross(setup.basis(setup.bones.hand, "tip").flexion);
  const contact: IAutoMovieVector3 = AutoMovieCoreVector3.scale(axis, 0.1);
  function tip(at: IAutoMovieMotionHumanArmGeometry.IPlaced): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(at.wrist, AutoMovieCoreQuaternion.rotateVector(at.hand, contact));
  }
  const point: IAutoMovieVector3 = tip(goal);
  assert.ok(AutoMovieCoreVector3.distance(tip(place(prior)), point) > 0.017);
  context.sites[0]![0] = {
    point, contact, disc: 0, rotation: goal.hand,
    freedom: { type: "cone", axis, from: 0, to: 20 },
  };
  const candidates: number[][] = prepareHumanArmTrajectoryContactCircle(
    context, 0, 0, undefined,
    (q) => AutoMovieCoreVector3.distance(place(q).wrist, goal.wrist) < 0.001,
  )(prior);
  assert.ok(candidates.length > 0);
  for (const candidate of candidates) {
    const shown: IAutoMovieMotionHumanArmGeometry.IPlaced = place(candidate);
    assert.ok(AutoMovieCoreVector3.distance(tip(shown), point) < 0.001);
    assert.ok(AutoMovieCoreVector3.distance(shown.wrist, goal.wrist) < 0.001);
  }
});

test("a hold's candidates keep its limited points within the admission's allowance", (): void => {
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    prepareHumanArmSetup(motionHumanBody("m-average"), "right");
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, 0, []);
  const place: ReturnType<ReturnType<typeof preparePlaceHumanArm>> =
    preparePlaceHumanArm(setup, false)(frame);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const goal: IAutoMovieMotionHumanArmGeometry.IPlaced = place(pose);
  const contact: IAutoMovieVector3 = { x: 0.03, y: 0.08, z: 0.02 };
  // A pivot and a lever point 114.6 mm along the hand's x axis, as an aimed
  // lens holds its attitude to 5 degrees.
  const limits: IAutoMovieHumanEffectorPointLimit[] = [
    { contact, bound: 0.005 },
    { contact: AutoMovieCoreVector3.addScaled(contact, { x: 1, y: 0, z: 0 }, 0.1146), bound: 0.005 },
  ];
  function at(
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    local: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      placed.wrist,
      AutoMovieCoreQuaternion.rotateVector(placed.hand, local),
    );
  }
  const point: IAutoMovieVector3 = at(goal, contact);
  const rotation: IAutoMovieQuaternion = goal.hand;
  // The farthest a limited point stands off its asked place, millimetres.
  function off(q: readonly number[]): number {
    const shown: IAutoMovieMotionHumanArmGeometry.IPlaced = place(q);
    return Math.max(...limits.map((limit: IAutoMovieHumanEffectorPointLimit): number => 1000 * AutoMovieCoreVector3.distance(
      at(shown, limit.contact),
      AutoMovieCoreVector3.add(
        point,
        AutoMovieCoreQuaternion.rotateVector(
          rotation,
          AutoMovieCoreVector3.subtract(limit.contact, contact),
        ),
      ),
    )));
  }
  const prior: number[] = [...pose];
  prior[0] = prior[0]! - 20;
  prior[6] = 10;
  const context: IContext = fixture.context([setup], [[frame]], [0], true);
  context.sites[0]![0] = { point, contact, disc: 0, rotation, limits };
  // The prior hand's circle and the prior distal angles' circle put the
  // contact on its site with the lever point tens of millimetres off; the
  // admission refuses those, and the asked hand's circle keeps both points.
  const candidates: number[][] = prepareHumanArmTrajectoryContactCircle(
    context, 0, 0,
  )(prior);
  assert.ok(candidates.length > 0);
  for (const q of candidates) {
    assert.ok(AutoMovieCoreVector3.distance(at(place(q), contact), point) < 0.001);
    assert.ok(off(q) <= 5, `${off(q)} mm`);
  }
});

test("a palm can return from the rim of its band to the requested point on a ball", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = prepareHumanArmSetup(body, "right");
  const frame = fixture.frame(setup, 0, []);
  const context = fixture.context([setup], [[frame]], [0], true);
  const place = preparePlaceHumanArm(setup, false)(frame);
  const pose: number[] = prepareEncodeHumanArm(setup)({
    upper: [30, 25, 0], lower: [70, 0, 0], hand: [0, 0, 0],
  });
  const goal = place(pose);
  const prior: number[] = [...pose];
  prior[6] = 10;
  const [normal] = humanContactFreedomAcross(setup.basis(setup.bones.hand, "palm").flexion);
  const contact: IAutoMovieVector3 = AutoMovieCoreVector3.scale(normal, 0.08);
  const axis = AutoMovieCoreQuaternion.rotateVector(goal.hand, normal);
  const point = AutoMovieCoreVector3.addScaled(goal.wrist, axis, 0.08);
  const centre = AutoMovieCoreVector3.addScaled(point, axis, 0.1);
  context.sites[0]![0] = {
    point, contact, disc: 0, rotation: goal.hand,
    freedom: { type: "sphere", normal, round: { radius: 0.1, band: 20 } },
  };
  const candidates = prepareHumanArmTrajectoryContactCircle(
    context, 0, 0, undefined,
    (q) => AutoMovieCoreVector3.distance(place(q).wrist, goal.wrist) < 0.001,
  )(prior);
  assert.ok(candidates.length > 0);
  for (const q of candidates) {
    const shown = place(q);
    const palm = AutoMovieCoreVector3.add(shown.wrist, AutoMovieCoreQuaternion.rotateVector(shown.hand, contact));
    assert.ok(Math.abs(AutoMovieCoreVector3.distance(palm, centre) - 0.1) < 0.001);
    assert.ok(AutoMovieCoreVector3.distance(palm, point) < 0.001);
  }
});
