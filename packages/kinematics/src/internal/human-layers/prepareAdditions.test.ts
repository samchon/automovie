import { nclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanLayer,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILayerSpan } from "./ILayerSpan";
import { carryLayers } from "./carryLayers";
import { prepareAdditions } from "./prepareAdditions";
import { prepareHumanLayers } from "./prepareHumanLayers";

const interval = { start: 0, end: 60 };

/** What the actions do: a pose of the listed angles, and a root that may walk. */
interface IActing {
  readonly joints?: (second: number) => Partial<Record<Bone, number>>;
  readonly walked?: (second: number) => number;
}

/**
 * The left foot stands 0.3 m to the left of the right one and 0.1 m ahead of it,
 * under hips 0.18 m apart that lie level with the origin of the pelvis.
 */
const placed: IAutoMovieResolvedBone[] = [];
for (const [bone, x, y, z] of [["leftFoot", 0.15, 0.08, 0.1], ["rightFoot", -0.15, 0.08, 0],
  ["hips", 0, 0.9, 0.05], ["leftUpperLeg", 0.09, 0.9, 0.05], ["rightUpperLeg", -0.09, 0.9, 0.05]] as const)
  placed[Index[bone]] = { bone, worldPosition: { x, y, z },
    localRotation: { x: 0, y: 0, z: 0, w: 1 }, worldRotation: { x: 0, y: 0, z: 0, w: 1 } };

function subject({ joints, walked }: IActing, second: number): Reader.ISubject {
  const still = { x: 0, y: 0, z: 0 };
  const poses: IAutoMovieJointPose[] = Object.entries(joints?.(second) ?? {}).map(([bone, flexion]) =>
    ({ bone: bone as Bone, flexion: flexion ?? null, abduction: null, twist: null }));
  return {
    id: "a", placement: null, frames: [], bones: placed, polygon: null,
    root: { position: { x: 0, y: 0, z: walked?.(second) ?? 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    motion: { pose: { skeleton: "human", root: null, joints: poses }, expression: null },
    clinical: null, velocity: still, angularVelocity: still, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null,
  };
}

function add(
  layers: readonly IAutoMovieMotionHumanLayer[],
  acting: IActing = {},
  rest: Partial<Pick<prepareAdditions.IProps, "contacts" | "led" | "events">> = {},
): prepareAdditions.IOutput {
  const spans: readonly ILayerSpan[] = layers.map((layer, index) => ({ index, layer, ...interval, fade: 0, onsets: [] }));
  const built = prepareHumanLayers({ performer: "a", seed: 11, layers: spans, led: [], seen: () => null, interval });
  if (!built.success) assert.fail(JSON.stringify(built.errors));
  return prepareAdditions({ layers: built.value, contacts: [], led: [], events: [], ...rest,
    read: ({ filmSecond }) => subject(acting, filmSecond) })!;
}

const unrest: IAutoMovieMotionHumanLayer = {
  type: "idle",
  sway: { rate: 8, forward: 0.02, sideways: 0.01 }, weightShift: { rate: 6, amplitude: 0.2 },
  headDrift: { rate: 12, amplitude: 4 }, fingers: { rate: 60, amplitude: 8 }, allowGazeDrift: 10,
};
const feet = [{ part: "leftFoot", ...interval }, { part: "rightFoot", ...interval }] as const;

/** The largest size a reading reaches over a span. */
function reach(read: (second: number) => number, start: number, end: number): number {
  let most: number = 0;
  for (let i = 0; i <= 200; ++i) most = Math.max(most, Math.abs(read(start + (end - start) * i / 200)));
  return most;
}

describe("prepareAdditions", () => {
  test("sums the layers bone by bone and lists every turn once", () => {
    const breath: IAutoMovieMotionHumanLayer = { type: "breath", rate: 15 };
    const mood: IAutoMovieMotionHumanLayer = { type: "posturalMood", mood: { thorax: 10, head: 6 } };
    const both = add([breath, mood]);
    const alone = add([breath]);
    for (const second of [0, 1.3, 20.2]) {
      const sum = both.at(second).joints, own = alone.at(second).joints;
      assert.ok(nclose(sum.get("chest")!.flexion, own.get("chest")!.flexion + 5, 1e-12));
      assert.deepEqual(sum.get("spine"), own.get("spine"));
      assert.equal(sum.get("head")!.flexion, 6);
    }
    assert.ok(both.times.every((second, i) => i === 0 || second > both.times[i - 1]!));
    assert.equal(prepareAdditions({ layers: [], contacts: [], led: [], events: [], read: () => null }), null);
  });

  test("a ribcage of one joint takes the whole bend of two, and a bone nobody has is refused", () => {
    const worn: ILayerSpan = { index: 0, layer: { type: "posturalMood", mood: { thorax: 10, neck: 4 } }, ...interval, fade: 0, onsets: [] };
    const built = prepareHumanLayers({ performer: "a", layers: [worn], led: [], seen: () => null, interval });
    if (!built.success) assert.fail(JSON.stringify(built.errors));
    const one = carryLayers("a", built.value, new Set<Bone>(["spine", "chest", "neck"]));
    if (!one.success) assert.fail(JSON.stringify(one.errors));
    const sum = prepareAdditions({ layers: one.value, contacts: [], led: [], events: [],
      read: ({ filmSecond }) => subject({}, filmSecond) })!.at(1).joints;
    assert.deepEqual([...sum].map(([bone, { flexion }]) => [bone, flexion]), [["chest", 10], ["neck", 4]]);
    const both = carryLayers("a", built.value, new Set<Bone>(["chest", "upperChest", "neck"]));
    assert.ok(both.success && both.value === built.value);
    const headless = carryLayers("a", built.value, new Set<Bone>(["spine", "chest"]));
    assert.deepEqual(!headless.success && headless.errors.map(({ kind, value }) => [kind, value]), [["reference", "neck"]]);
  });

  test("unrest dies down before an action moves its part, and returns after it", () => {
    const nod: IActing = { joints: (second) => ({ head: second > 20 && second < 26 ? 20 * Math.sin(second - 20) ** 2 : 0, spine: second }) };
    const free = add([unrest], {}, { contacts: feet });
    const sum = add([unrest], nod, { contacts: feet, events: [20, 26] });
    function head(from: prepareAdditions.IOutput): (second: number) => number {
      return (second) => { const { flexion, abduction, twist } = from.at(second).joints.get("head")!; return Math.hypot(flexion, abduction, twist); };
    }
    assert.ok(reach(head(free), 20, 26) > 0.5);
    assert.equal(reach(head(sum), 20, 26), 0);
    // The parts the action leaves alone are as they were.
    for (const second of [5, 19, 27, 40]) assert.deepEqual(sum.at(second), free.at(second));
    for (const second of [21, 24]) {
      assert.deepEqual(sum.at(second).joints.get("neck"), free.at(second).joints.get("neck"));
      assert.deepEqual(sum.at(second).pelvis, free.at(second).pelvis);
    }
    // The way down and back has no jump in value or speed.
    const turn = (second: number): number => sum.at(second).joints.get("head")!.twist;
    let last: number = turn(19), speed: number = 0;
    for (let i = 1; i <= 8000; ++i) {
      const value: number = turn(19 + i / 1000);
      const next: number = (value - last) * 1000;
      assert.ok(Math.abs(next) < 25 && (i === 1 || Math.abs(next - speed) < 0.3), `${i}: ${next} after ${speed}`);
      last = value;
      speed = next;
    }
  });

  test("a held gaze keeps the head and the eyes, and a touching hand its fingers", () => {
    const sum = add([unrest], {}, {
      contacts: [...feet, { part: "leftHand", start: 10, end: 40 }], led: [{ start: 15, end: 30 }],
    });
    for (const bone of ["neck", "head", "leftEye", "rightEye"] as const)
      assert.equal(reach((second) => sum.at(second).joints.get(bone)!.twist, 15, 30), 0);
    assert.ok(reach((second) => sum.at(second).joints.get("leftEye")!.twist, 31, 60) > 3);
    function bend(hand: "left" | "right"): number {
      return Math.max(...(["Index", "Middle", "Ring", "Little"] as const).map((finger) =>
        reach((second) => sum.at(second).joints.get(`${hand}${finger}Proximal`)!.flexion, 10, 40)));
    }
    assert.equal(bend("left"), 0);
    assert.ok(bend("right") > 2);
  });

  test("a walk keeps the pelvis and the weight, and the weight shifts on both feet only", () => {
    const sum = add([unrest], { walked: (second) => Math.min(10, Math.max(0, second - 20)) }, {
      contacts: [{ part: "leftFoot", ...interval }, { part: "rightFoot", start: 0, end: 45 }], events: [20, 30],
    });
    assert.equal(reach((second) => sum.at(second).pelvis.z, 20, 30), 0);
    assert.ok(reach((second) => sum.at(second).pelvis.z, 45, 60) > 0.005);
    const shift = add([{ type: "idle", weightShift: { rate: 6, amplitude: 0.2 } }],
      { walked: (second) => Math.min(10, Math.max(0, second - 20)) }, {
        contacts: [{ part: "leftFoot", ...interval }, { part: "rightFoot", start: 0, end: 45 }], events: [20, 30],
      });
    const across = (second: number): number => shift.at(second).pelvis.x;
    assert.equal(reach(across, 20, 30), 0);
    assert.equal(reach(across, 45, 60), 0);
    // A fifth of the weight more than half stands a fifth of the way between the feet from its middle.
    // Turning by three degrees about a hip 0.09 m aside moves it by less than a millimetre more.
    assert.ok(reach(across, 0, 19) > 0.09 * 0.3 && reach(across, 0, 45) <= 0.2 * 0.3 + 0.001);
    for (const second of [3, 9, 14, 40]) {
      const { x, z } = shift.at(second).pelvis;
      assert.ok(nclose(z, x / 3, 0.001));
    }
  });

  test("a loaded hip keeps its height, the other one drops and the back stays upright", () => {
    const shift = add([{ type: "idle", weightShift: { rate: 6, amplitude: 0.2 } }], {}, { contacts: feet });
    let steepest: number = 0;
    let height: number = shift.at(0).pelvis.y;
    let speed: number = 0;
    for (let i = 1; i <= 60_000; ++i) {
      const { joints, pelvis } = shift.at(i / 1000);
      const degrees: number = joints.get("hips")!.abduction;
      const rise: number = 0.09 * Math.sin(degrees * Math.PI / 180);
      assert.equal(joints.get("spine")!.abduction + degrees, 0);
      // The left hip rises by a positive turn of the pelvis and goes down with it.
      const [left, right] = [pelvis.y + rise, pelvis.y - rise];
      if (Math.abs(degrees) >= 1.5) {
        assert.ok(nclose(Math.max(left, right), 0, 1e-12));
        assert.ok(pelvis.x * degrees > 0, "the pelvis stands over the hip that stays up");
      }
      steepest = Math.max(steepest, Math.abs(degrees));
      const next: number = (pelvis.y - height) * 1000;
      assert.ok(Math.abs(next - speed) < 0.001, `${i}: ${next} after ${speed}`);
      height = pelvis.y;
      speed = next;
    }
    assert.ok(steepest > 1.5 && steepest <= 3 + 1e-12);
  });

  test("a movement that comes back every quarter of a second is found", () => {
    const shaken: IActing = { joints: (second) => ({ head: second > 20 && second < 26 ? 5 * Math.sin(4 * Math.PI * second) ** 2 : 0 }) };
    const sum = add([unrest], shaken, { contacts: feet, events: [20, 26] });
    assert.equal(reach((second) => sum.at(second).joints.get("head")!.twist, 20.1, 25.9), 0);
  });
});
