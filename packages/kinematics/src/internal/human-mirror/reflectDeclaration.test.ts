import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { poseKeys } from "../human-action/poseKeys";
import { reflectDeclaration } from "./reflectDeclaration";

type Law = Parameters<typeof reflectDeclaration>[0];
type Keyed = Extract<IHumanAction.Part, { type: "poseKeys" }>;

const law: Law = {
  type: "human", timing: { type: "sequence", props: { phases: [{ name: "leftFirst", length: 1 }] } },
  base: { type: "entered", props: {} }, parts: [], policy: { family: "kick" },
};
const knob: IAutoMovieMotionFrameTarget = { type: "site", entity: "door", site: "leftKnob" };
const still = { x: 0, y: 0, z: 0, w: 1 };

function image(part: IAutoMovieMotionHumanOperand): unknown {
  return reflectDeclaration(law, { operands: { left: part } }, "actor").binding!.operands!.left;
}

test("a kick changes its leg and the lateral part of what is stated in the body", () => {
  assert.deepEqual(image({ type: "reachStrike", props: {
    limb: "rightLeg", side: "right", drive: { type: "speed", speed: 9 }, follow: 0.1,
    goal: { effector: { type: "foot", side: "right" }, target: { type: "offset", of: { type: "root" },
      transform: { position: { x: -0.2, y: 1, z: 0.7 }, rotation: still } } },
    through: { x: 0.6, y: 0, z: 0.8 }, start: "start", time: "hit", end: "end",
  } }), { type: "reachStrike", props: {
    limb: "leftLeg", side: "left", drive: { type: "speed", speed: 9 }, follow: 0.1,
    goal: { effector: { type: "foot", side: "left" }, target: { type: "offset", of: { type: "root" },
      transform: { position: { x: 0.2, y: 1, z: 0.7 }, rotation: still } } },
    through: { x: -0.6, y: 0, z: 0.8 }, start: "start", time: "hit", end: "end",
  } });
});

test("the trunk turns the other way, and a midline joint keeps its flexion", () => {
  assert.deepEqual(image({ type: "trunkTurn", props: { by: { type: "yaw", degrees: 40 }, start: "start", end: "end" } }),
    { type: "trunkTurn", props: { by: { type: "yaw", degrees: -40 }, start: "start", end: "end" } });
  assert.deepEqual(image({ type: "add", props: { start: "start", end: "end",
    angles: { spine: [10, 5, -3], leftUpperArm: [80, 20, 15] } } }),
  { type: "add", props: { start: "start", end: "end",
    angles: { spine: [10, -5, 3], rightUpperArm: [80, 20, 15] } } });
});

test("the other hand goes to a site of a prop, which stays with its offset", () => {
  const offset = { position: { x: 0.03, y: 0, z: 0 }, rotation: still };
  const shown = image({ type: "reachArm", props: { side: "right", stages: [{ type: "goal", start: "a", end: "b",
    goal: { effector: { type: "hand", side: "right", surface: "palm" }, target: knob, offset } }] } });
  assert.deepEqual(shown, { type: "reachArm", props: { side: "left", stages: [{ type: "goal", start: "a", end: "b",
    goal: { effector: { type: "hand", side: "left", surface: "palm" }, target: knob, offset } }] } });
});

test("a site of the own body changes sides and a partner's does not", () => {
  function touched(entity: string | undefined): unknown {
    const shown = image({ type: "reachPoint", props: { side: "left", times: { point: "hit" },
      target: { type: "site", entity, site: "cheekLeft" } } }) as { props: { side: string; target: { site: string } } };
    return [shown.props.side, shown.props.target.site];
  }
  assert.deepEqual(touched(undefined), ["right", "cheekRight"]);
  assert.deepEqual(touched("actor"), ["right", "cheekRight"]);
  assert.deepEqual(touched("peer"), ["right", "cheekLeft"]);
});

test("a posture keyed from the entry reflects and one keyed in the world keeps its place", () => {
  function keyed(frame: "entry" | "world"): unknown {
    return image({ type: "poseKeys", props: { frame, keys: [{ time: "hit", posture: {
      root: { x: 0.3, y: 0.9, z: 0.1 }, yaw: 25, pitch: 5, roll: 8, joints: { head: [4, 6, 20] },
      limbs: { leftArm: { point: { x: 0.5, y: 1, z: 0.4 }, bend: { x: 1, y: 0, z: 0 } } },
    } }] } });
  }
  const posture = { pitch: 5, roll: -8, joints: { head: [4, -6, -20] } };
  assert.deepEqual(keyed("entry"), { type: "poseKeys", props: { frame: "entry", keys: [{ time: "hit", posture: {
    ...posture, root: { x: -0.3, y: 0.9, z: 0.1 }, yaw: -25,
    limbs: { rightArm: { point: { x: -0.5, y: 1, z: 0.4 }, bend: { x: -1, y: 0, z: 0 } } },
  } }] } });
  assert.deepEqual(keyed("world"), { type: "poseKeys", props: { frame: "world", keys: [{ time: "hit", posture: {
    ...posture, root: { x: 0.3, y: 0.9, z: 0.1 }, yaw: 25,
    limbs: { rightArm: { point: { x: 0.5, y: 1, z: 0.4 }, bend: { x: 1, y: 0, z: 0 } } },
  } }] } });
});

test("a mirrored turn plays the reflected motion at every instant", () => {
  const instants = [{ name: "start", filmSecond: 0 }, { name: "mid", filmSecond: 0.4 }, { name: "end", filmSecond: 1 }];
  function key(time: string, x: number, yaw: number, roll: number, bend: number): Keyed["props"]["keys"][number] {
    return { time, posture: { root: { x, y: 0, z: bend / 100 }, yaw, pitch: 4, roll, limbs: {},
      joints: { spine: [bend, bend / 2, yaw / 3], leftUpperArm: [bend, 12, 7] } } };
  }
  const stated: Keyed = { type: "poseKeys", props: { frame: "entry",
    keys: [key("start", 0, 0, 0, 0), key("mid", 0.2, 35, 6, 20), key("end", -0.1, 80, -3, 10)] } };
  const entry = { position: { x: 0, y: 0, z: 0 }, rotation: still };
  const played = poseKeys({ instants }, stated.props, entry, [], ["spine", "leftUpperArm"])!;
  const mirrored = poseKeys({ instants }, (image(stated) as Keyed).props, entry, [], ["spine", "rightUpperArm"])!;
  for (let i = 0; i <= 50; ++i) {
    const a = played.read(i / 50, false), b = mirrored.read(i / 50, false);
    assert.ok(a.frame && b.frame);
    // Across the plane x = 0, a point changes the sign of x and a rotation those of its y and z.
    const { position: p, rotation: q } = a.frame;
    assert.ok(Math.hypot(b.frame.position.x + p.x, b.frame.position.y - p.y, b.frame.position.z - p.z) < 1e-9);
    assert.ok(Math.hypot(b.frame.rotation.x - q.x, b.frame.rotation.y + q.y, b.frame.rotation.z + q.z,
      b.frame.rotation.w - q.w) < 1e-9);
    const [spine, arm] = a.joints, [otherSpine, otherArm] = b.joints;
    assert.ok(Math.hypot(otherSpine!.flexion! - spine!.flexion!, otherSpine!.abduction! + spine!.abduction!,
      otherSpine!.twist! + spine!.twist!) < 1e-9);
    assert.ok(Math.hypot(otherArm!.flexion! - arm!.flexion!, otherArm!.abduction! - arm!.abduction!,
      otherArm!.twist! - arm!.twist!) < 1e-9);
  }
});

test("a side its contract leaves to a default is stated on the other side", () => {
  assert.deepEqual(image({ type: "lookTilt", props: { roll: 12, start: "start", end: "end" } }),
    { type: "lookTilt", props: { roll: 12, toward: "right", start: "start", end: "end" } });
});

test("a circle opens at the mirrored angle and runs the other way", () => {
  // On the unit circle, (cos a, sin a) becomes (-cos a, sin a) = (cos(180 - a), sin(180 - a)).
  assert.deepEqual(image({ type: "traceAlong", props: {
    effector: { type: "hand", side: "right" }, frame: { type: "root" }, start: "a", end: "b",
    path: { type: "circle", radius: 0.2, start: 30, turns: 2 },
  } }), { type: "traceAlong", props: {
    effector: { type: "hand", side: "left" }, frame: { type: "root" }, start: "a", end: "b",
    path: { type: "circle", radius: 0.2, start: 150, turns: -2 },
  } });
});

test("a reflection of a reflection is the declaration", () => {
  const binding: IAutoMovieMotionHumanBinding = {
    decisive: "leftFirst", cycle: { count: 2, first: "leftFirst", last: "leftFirst", boundary: "next" },
    sided: {
      by: { type: "dominant", limb: "hand", other: true },
      left: { groups: { action: [{ type: "handBack", props: {
        side: "left", site: "hipRight", contact: "a", release: "b", back: "end", turn: 15 } }] } },
      right: { mirror: true, operands: { step: { type: "stepShuffle", props: {
        travel: { type: "stance", direction: "left" }, turn: 30, start: "start", end: "end" } } } },
    },
  };
  const once = reflectDeclaration(law, binding, "actor");
  assert.notDeepEqual(once.binding, binding);
  assert.equal(once.binding!.cycle, binding.cycle);
  assert.deepEqual(reflectDeclaration(once.law, once.binding, "actor"), { law, binding });
});
