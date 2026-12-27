import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../statement/onPart";
import { STAGE_START } from "../test/staging/STAGE_START";
import { FINGERS } from "../whole-body/FINGERS";
import { SIDES } from "../whole-body/SIDES";
import { FLOOR_EXERCISES } from "./FLOOR_EXERCISES";
import type { IExerciseCourse } from "./IExerciseCourse";
import { armsOf } from "./armsOf";
import { exerciseBody } from "./exerciseBody";

const POSE = { hips: null, arms: [0, 5] } as const satisfies IExerciseCourse.IPose;
const FLAT = { fingers: FINGERS.flat } as const;

/** Degrees of the first joint of an index finger at each position, where the position states them. */
const indexOf = (side: "left" | "right", poses: readonly IExerciseCourse.IPose[], loads: Parameters<typeof armsOf>[1] = {}): readonly unknown[] =>
  armsOf("a", loads, poses).map(({ bends }) => bends.find(({ coordinate }) => coordinate.of === `${side}IndexProximal` && coordinate.axis === "flexion")?.value);

const BODY = exerciseBody({
  body: "a", stood: STAGE_START, ground: onPart("floor", "top"), side: "right",
  count: undefined, alternates: false, expanded: false, order: undefined, on: { site: onPart("floor", "top") },
});

describe("The hands of an exercise", (): void => {
  test("a hand has the fingers that its own position states, whatever the one before stated", (): void => {
    const poses = [
      { ...POSE, hands: { left: FLAT, right: FLAT } },
      { ...POSE, hands: { left: {}, right: FLAT } },
      { ...POSE },
    ];
    assert.deepEqual(indexOf("left", poses), [0, undefined, undefined]);
    assert.deepEqual(indexOf("right", poses), [0, 0, undefined]);
  });

  test("a position says the same of the hands wherever it stands in the order", (): void => {
    const [flat, plain] = [{ ...POSE, hands: { left: FLAT, right: {} } }, { ...POSE, hands: { left: {}, right: {} } }] as const;
    const [forth, back] = [armsOf("a", {}, [flat, plain]), armsOf("a", {}, [plain, flat])];
    assert.deepEqual(forth, [back[1], back[0]]);
  });

  test("fingers round a weight stay with it, and the other hand is as stated", (): void => {
    const poses = [{ ...POSE, hands: { left: FLAT, right: FLAT } }];
    assert.deepEqual(indexOf("left", poses, { left: "weight" }), [undefined]);
    assert.deepEqual(indexOf("right", poses, { left: "weight" }), [0]);
  });

  test("hands that lie flat through an exercise state it at each of its positions", (): void => {
    const sun = FLOOR_EXERCISES.sunSalutation(BODY).goes.positions;
    const elbows = FLOOR_EXERCISES.forearmPlank(BODY).goes.positions;
    const rows: Readonly<Record<string, readonly IExerciseCourse.IPose[]>> = {
      // The arms hang again as the body stands at the end.
      sunSalutation: sun.slice(0, sun.findIndex(({ name }) => name === "rest")),
      forearmPlank: elbows.slice(elbows.findIndex(({ name }) => name === "props")),
      birdDog: FLOOR_EXERCISES.birdDog(BODY).set!.turns.flatMap(({ positions }) => positions),
    };
    for (const [name, poses] of Object.entries(rows)) {
      assert.ok(poses.length > 3, name);
      for (const side of SIDES) assert.deepEqual(indexOf(side, poses), poses.map(() => 0), `${name} ${side}`);
    }
  });
});
