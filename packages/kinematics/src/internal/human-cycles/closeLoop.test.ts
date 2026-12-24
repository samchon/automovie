import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanLoop,
  IAutoMovieMotionRootPolicy,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { closeLoop } from "./closeLoop";

type PoseKeys = Extract<IHumanAction.Part, { type: "poseKeys" }>;
type Key = PoseKeys["props"]["keys"][number];

const instants = [{ name: "start", filmSecond: 0 }, { name: "mid", filmSecond: 1 }, { name: "end", filmSecond: 2 }];
const still = { x: 0, y: 0, z: 0, w: 1 };

function loop(motion: IAutoMovieMotionRootPolicy.IAxis["motion"], closure: "spread" | "none" = "spread"): IAutoMovieMotionHumanLoop {
  const axis: IAutoMovieMotionRootPolicy.IAxis = { motion, origin: "preserveStart" };
  return { count: 3, closure, root: { heading: axis, height: axis, ground: axis } };
}

function key(time: string, x: number, z: number, lean: number, speed: number): Key {
  return { time, velocity: { x: 0, y: 0, z: speed }, posture: {
    root: { x, y: 0, z }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: { spine: [lean, 0, 0] },
  } };
}

function part(frame: "entry" | "world", keys: readonly Key[]): PoseKeys {
  return { type: "poseKeys", props: { frame, keys } };
}

function near(a: Frame, b: Frame): void {
  // The seam may jump by less than 1 mm and 0.5 degrees. A closed one does not jump at all.
  assert.ok(V.distance(a.position, b.position) < 1e-9, `${V.distance(a.position, b.position)} m`);
  assert.ok(Q.angle(a.rotation, b.rotation) < 1e-4, `${Q.angle(a.rotation, b.rotation)} degrees`);
}

/** Play three passes, each entered where the one before it ended, and give the place each ended at. */
function play(keys: readonly Key[], policy: IAutoMovieMotionHumanLoop): readonly Frame[] {
  const closed = closeLoop([part("entry", keys)], instants, policy);
  assert.ok(closed.success);
  const { parts, opening } = closed.value;
  const only = parts[0]!;
  assert.ok(only.type === "poseKeys");
  const ends: Frame[] = [];
  let entered: readonly IAutoMovieJointPose[] = [];
  let place: Frame = { position: { x: 3, y: 0, z: -2 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) };
  let speed: number | undefined;
  for (let pass = 0; pass < 3; ++pass) {
    const from: Frame = pass && opening
      ? Rigid.prepareCompose(place)(Rigid.prepareRelative(opening)({ position: { x: 0, y: 0, z: 0 }, rotation: still })) : place;
    const curve = poseKeys({ instants: instants.map(({ name, filmSecond }) => ({ name, filmSecond: filmSecond + 2 * pass })) },
      only.props, from, entered, ["spine"]);
    assert.ok(curve);
    const first = curve.read(2 * pass, false);
    const last = curve.read(2 * pass + 2, true);
    assert.ok(first.frame && last.frame && first.velocity && last.velocity);
    if (pass) {
      near(first.frame, place);
      assert.ok(nclose(V.length(first.velocity), speed!, 1e-9));
      assert.ok(nclose(first.joints[0]!.flexion!, entered[0]!.flexion!, 1e-9));
    }
    place = last.frame;
    speed = V.length(last.velocity);
    entered = last.joints;
    ends.push(last.frame);
  }
  return ends;
}

test("passes of a stripped sway meet in pose and speed and never add up", () => {
  // The pass opens 0.1 m beside the entered place and would end 0.1 m further out.
  const ends = play([key("start", 0.1, 0, 5, 0), key("mid", 0.4, 0, 20, 0), key("end", 0.2, 0, 9, 0)], loop("stripped"));
  near(ends[1]!, ends[0]!);
  near(ends[2]!, ends[0]!);
});

test("passes of a baked advance go on from the last end at an unbroken speed", () => {
  const ends = play([key("start", 0.1, 0, 5, 0.5), key("mid", 0.1, 0.5, 20, 0.5), key("end", 0.1, 1, 9, 0.5)], loop("baked"));
  assert.ok(nclose(V.distance(ends[0]!.position, ends[1]!.position), 1, 1e-9));
  assert.ok(nclose(V.distance(ends[0]!.position, ends[2]!.position), 2, 1e-9));
});

test("what is left at the end is shared out from none at the first key to all at the last", () => {
  const keys = [key("start", 0.1, 0, 5, 0), key("mid", 0.4, 0, 20, 0), key("end", 0.2, 0, 9, 0)];
  function leans(policy: IAutoMovieMotionHumanLoop): readonly (readonly [number, number])[] {
    const closed = closeLoop([part("entry", keys)], instants, policy);
    assert.ok(closed.success && closed.value.parts[0]!.type === "poseKeys");
    return closed.value.parts[0].props.keys.map(({ posture }) => [posture.root.x, posture.joints.spine![0]]);
  }
  // Half of the time carries half of the 0.1 m and of the 4 degrees, by the symmetry of the share.
  const expected = [[0.1, 5], [0.35, 18], [0.1, 5]] as const;
  for (const [i, [x, lean]] of leans(loop("stripped")).entries())
    assert.ok(nclose(x, expected[i]![0], 1e-12) && nclose(lean, expected[i]![1], 1e-12));
  assert.deepEqual(leans(loop("baked", "none")), [[0.1, 5], [0.4, 20], [0.2, 9]]);
});

test("keys in the world cannot carry a pass on, and say how far it would jump", () => {
  const keys = [key("start", 0, 0, 0, 0), key("end", 0, 0.6, 0, 0)];
  const refused = closeLoop([part("world", keys)], instants, loop("baked"));
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.value, 0.6);
  assert.ok(closeLoop([part("world", keys)], instants, loop("stripped")).success);
});
