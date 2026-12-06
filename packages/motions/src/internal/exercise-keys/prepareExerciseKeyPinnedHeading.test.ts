import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareExerciseKeyFrom } from "./prepareExerciseKeyFrom";
import { prepareExerciseKeyMean } from "./prepareExerciseKeyMean";
import { prepareExerciseKeyPinnedHeading } from "./prepareExerciseKeyPinnedHeading";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const TOLERANCE: number = 1e-9;

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) <= TOLERANCE;
}

test("places the bearing bones' mean at the place, raised by the key's lift", async () => {
  const body = await humanFixtureBody("m-average");
  const pins: IAutoMovieMotionHumanExerciseKey.Pin[] = ["leftHand", "rightHand"];
  const key: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...prepareExerciseKeyFrom(body)({ pitch: 70 }, { hip: 70, shoulder: 80 }),
    lift: 0.05,
  };
  const posed = prepareExerciseKeyPinnedHeading(body, pins);
  const mean = prepareExerciseKeyMean(body, pins);
  for (const [yaw, place] of [
    [0, { x: 0, y: 0, z: 0 }],
    [90, { x: 1.5, y: 0.2, z: -2 }],
    [-135, { x: -3, y: 0, z: 0.75 }],
  ] as const) {
    const posture = posed(key, yaw, place);
    assert.equal(posture.yaw, yaw + key.yaw);
    const lifted: IAutoMovieVector3 = { ...place, y: place.y + 0.05 * body.measure.stature };
    assert.ok(near(mean(posture), lifted), `${yaw}`);
  }
});

test("moves the root by exactly the change of place", async () => {
  const body = await humanFixtureBody("m-average");
  const key = prepareExerciseKeyFrom(body)({ pitch: 20 }, { knee: 30 });
  const posed = prepareExerciseKeyPinnedHeading(body, ["leftFoot", "rightFoot"]);
  const a = posed(key, 30, { x: 0, y: 0, z: 0 }).root;
  const b = posed(key, 30, { x: 0.25, y: -0.5, z: 4 }).root;
  assert.ok(near(AutoMovieEngineVector3.subtract(b, a), { x: 0.25, y: -0.5, z: 4 }));
});

test("reads the same root with or without a requested bone demand", async () => {
  const body = await humanFixtureBody("m-average");
  const key = prepareExerciseKeyFrom(body)({ pitch: 45 }, { hip: 45 });
  const place: IAutoMovieVector3 = { x: 0.3, y: 0.9, z: -0.1 };
  const raw = prepareExerciseKeyPinnedHeading(body, ["gripLeft", "gripRight"])(key, 0, place);
  const requested = prepareExerciseKeyPinnedHeading(body, ["gripLeft", "gripRight"], [
    "leftHand",
    "rightHand",
  ])(key, 0, place);
  assert.ok(near(raw.root, requested.root));
});
