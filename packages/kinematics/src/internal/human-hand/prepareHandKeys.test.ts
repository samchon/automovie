import type { IAutoMovieJointPose, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitHandCustody } from "./admitHandCustody";
import { prepareHandKeys } from "./prepareHandKeys";

const root = { position: { x: 3, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const row = { instants: ["start", "touch", "hold", "open", "end"].map((name, filmSecond) => ({ name, filmSecond })) };
const bones = [
  "leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal",
  "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal",
  "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal",
  "leftRingProximal", "leftRingIntermediate", "leftRingDistal",
  "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal",
] as const;
const entry: IAutoMovieJointPose[] = [{ bone: "leftIndexProximal", flexion: 12, abduction: 2, twist: null }];

test("omitted fingers stay still across passing keys and return to their own entry angles", () => {
  const result = prepareHandKeys(row, { type: "handSequence", props: {
    side: "left", back: "end", keys: [
      { time: "touch", digits: [{ type: "pose", digit: "index", flexion: [45, 60, 20], spread: 5 }] },
      { time: "hold", digits: [{ type: "pose", digit: "thumb", flexion: [15, 30, 10], spread: 8 }] },
      { time: "open", stop: true, digits: [
        { type: "pose", digit: "index", flexion: [10, 5, 0] },
        { type: "pose", digit: "thumb", flexion: [25, 40, 30] },
      ] },
    ],
  } }, root, entry, bones);
  assert.ok(result.success);
  const track = result.value;
  for (const t of [1.5, 2, 1, 1.75]) {
    const sample = track.read(t, false);
    assert.equal(sample.frame, null);
    assert.equal(sample.joints.length, 6);
    const index = sample.joints.find((joint) => joint.bone === "leftIndexProximal");
    assert.equal(index?.flexion, 45);
    assert.equal(index?.abduction, 5);
  }
  assert.equal(track.read(2, false).joints.find((j) => j.bone === "leftThumbMetacarpal")?.abduction, 8);
  assert.equal(track.read(2, false).joints.find((j) => j.bone === "leftThumbProximal")?.flexion, 30);
  assert.equal(track.read(4, true).joints.find((j) => j.bone === "leftIndexProximal")?.flexion, 12);
  assert.ok(track.jointRates(3, true).every((joint) => joint.flexion === 0));
  assert.ok(track.jointRates(2, false).some((joint) => joint.bone === "leftThumbDistal" && joint.flexion! > 0));
});

test("pointing holds the extended index and folded digits until withdrawal", () => {
  const result = prepareHandKeys(row, { type: "reachArm", props: {
    side: "left", shape: "point", start: "start", back: "end",
    stages: [{ type: "goal", start: "touch", end: "open", goal: {
      effector: { type: "hand", side: "left", surface: "indexTip" }, target: { type: "world", transform: root },
    } }],
  } }, root, entry, bones);
  assert.ok(result.success);
  for (const t of [1, 1.75, 2, 3])
    assert.deepEqual(result.value.read(t, false).joints.map((joint) => joint.flexion),
      [0, 40, 50, 0, 0, 0, 85, 95, 90, 85, 95, 90, 85, 95, 90]);
  for (const t of [0, 4])
    assert.equal(result.value.read(t, false).joints.find((j) => j.bone === "leftIndexProximal")?.flexion, 12);
});

test("a guard closes the index with the other fingers and holds through the final key", () => {
  const result = prepareHandKeys(row, { type: "reachArm", props: {
    side: "left", shape: "fist", start: "start",
    stages: [{ type: "goal", start: "touch", end: "end", goal: {
      effector: { type: "hand", side: "left", surface: "fist" }, target: { type: "world", transform: root },
    } }],
  } }, root, entry, bones);
  assert.ok(result.success);
  for (const t of [4, 1, 2.5])
    assert.deepEqual(result.value.read(t, false).joints.map((joint) => joint.flexion),
      [0, 40, 50, 85, 95, 90, 85, 95, 90, 85, 95, 90, 85, 95, 90]);
});

test("multi-stage reachArm holds fist shape across all goal stages and relaxes by back", () => {
  const goal = { effector: { type: "hand", side: "left", surface: "palm" }, target: { type: "world", transform: root } } as const;
  const result = prepareHandKeys(row, { type: "reachArm", props: {
    side: "left", shape: "fist", start: "start", back: "end",
    stages: [
      { type: "goal", start: "touch", end: "touch", goal },
      { type: "goal", start: "open", end: "open", goal },
    ],
  } }, root, entry, bones);
  assert.ok(result.success);
  for (const t of [1, 2, 3])
    assert.deepEqual(result.value.read(t, false).joints.map((joint) => joint.flexion),
      [0, 40, 50, 85, 95, 90, 85, 95, 90, 85, 95, 90, 85, 95, 90]);
  for (const t of [0, 4])
    assert.equal(result.value.read(t, false).joints.find((j) => j.bone === "leftIndexProximal")?.flexion, 12);
});

test("a shape formed at entry uses the available hold and returns to the entered hand", () => {
  const track = prepareHandKeys(row, { type: "handShape", props: {
    side: "left", shape: "fist", start: "start", end: "open",
  } }, root, entry, bones);
  assert.ok(track.success);
  const flexion = (second: number) => track.value.read(second, false).joints
    .find((joint) => joint.bone === "leftIndexProximal")?.flexion;
  assert.deepEqual([0, 1, 1.5, 2, 3].map(flexion), [12, 85, 85, 85, 12]);
});

test("named shapes reuse the finger presets and add curl only to the four fingers", () => {
  for (const [shape, thumb, index, rest] of [
    ["point", [0, 40, 50], [1, 1, 1], [86, 96, 91]],
    ["fist", [0, 40, 50], [86, 96, 91], [86, 96, 91]],
    ["relaxed", [0, 25, 25], [36, 31, 21], [36, 31, 21]],
    ["bridge", [0, 0, 0], [1, 1, 1], [1, 1, 1]],
    ["flat", [0, 0, 0], [1, 1, 1], [1, 1, 1]],
  ] as const) {
    const track = prepareHandKeys(row, { type: "handShape", props: {
      side: "left", shape, start: "touch", end: "open", curl: 1,
    } }, root, entry, bones);
    assert.ok(track.success);
    for (const t of [1, 3, 1])
      assert.deepEqual(track.value.read(t, false).joints.map((j) => j.flexion),
        t === 1 ? [...thumb, ...index, ...rest, ...rest, ...rest] :
          [0, 0, 0, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  }
});

test("a release opens only the specified hand and holds it past the last knot", () => {
  const part = { type: "handShape", props: { side: "left", shape: "flat", start: "open" } } as const;
  const result = prepareHandKeys(row, part, root, entry, [...bones, "rightIndexProximal", "leftHand"]);
  assert.ok(result.success);
  assert.equal(result.value.start, 3);
  for (const t of [5, 3, 3.5]) {
    const sample = result.value.read(t, false);
    assert.equal(sample.joints.length, 15);
    assert.ok(sample.joints.every((joint) => joint.bone.startsWith("left") && joint.flexion === 0));
  }
  assert.equal(prepareHandKeys(row, part, root, entry, bones.slice(1)).success, false);
});

test("a digit cannot have conflicting prescriptions or missing time", () => {
  const pose = { type: "pose", digit: "index", flexion: [20, 15, 5] } as const;
  for (const key of [{ time: "touch", digits: [pose, pose] }, { time: "missing", digits: [pose] }]) {
    const result = prepareHandKeys(row, { type: "handSequence", props: {
      side: "left", keys: [key],
    } }, root, entry, bones);
    assert.ok(!result.success);
  }
});

test("a held sequence needs the same rigid socket until the end of the action", () => {
  const hold: Reader.ICustody = { carrier: "a", site: "gripLeft", prop: "inhaler", bone: "leftHand",
    frame: root, moving: false, interval: { start: 0, end: 4 } };
  const rigs = new Map([["a", { parents: new Map(), sites: new Map([
    ["gripLeft", { bone: "leftHand" as const, frame: root }],
  ]) }]]);
  function accepts(item: Reader.ICustody): boolean {
    return admitHandCustody({ rigs, custody: [item] }, { performer: "a", interval: { start: 1, end: 4 } },
      { side: "left", prop: "inhaler", keys: [{ time: "touch", digits: [
        { type: "pose", digit: "index", flexion: [20, 15, 5] },
      ] }] }).success;
  }
  assert.ok(accepts(hold));
  assert.ok(!accepts({ ...hold, site: "gripRight" }));
  assert.ok(!accepts({ ...hold, moving: true }));
  assert.ok(!accepts({ ...hold, interval: { start: 0, end: 3 } }));
});
