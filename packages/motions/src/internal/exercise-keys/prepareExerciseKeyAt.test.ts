import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";

import { exerciseKeyPosed } from "./exerciseKeyPosed";
import { exerciseKeyStanding } from "./exerciseKeyStanding";
import { prepareExerciseKeyAt } from "./prepareExerciseKeyAt";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const TOLERANCE: number = 1e-9;

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) <= TOLERANCE;
}

function shifted(bones: IAutoMovieResolvedBones, by: IAutoMovieVector3): IAutoMovieResolvedBones {
  return bones.map((bone) =>
    bone === undefined
      ? bone
      : { ...bone, worldPosition: AutoMovieEngineVector3.add(bone.worldPosition, by) },
  ) as IAutoMovieResolvedBones;
}

test("reads a bone pin as that bone's origin", async () => {
  const body = await humanFixtureBody("m-average");
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(exerciseKeyPosed(exerciseKeyStanding(body), 0)),
  );
  const hips = bones.find((b) => b?.bone === "hips")!;
  assert.deepEqual(prepareExerciseKeyAt(body, "hips")(bones), hips.worldPosition);
});

test("carries a grip socket rigidly with its hand", async () => {
  const body = await humanFixtureBody("m-average");
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(exerciseKeyPosed(exerciseKeyStanding(body), 30)),
  );
  for (const [pin, hand] of [
    ["gripLeft", "leftHand"],
    ["gripRight", "rightHand"],
  ] as const) {
    const at = prepareExerciseKeyAt(body, pin);
    const point: IAutoMovieVector3 = at(bones);
    // The socket lies on its hand, a palm's depth from the wrist.
    const wrist: IAutoMovieVector3 = bones.find((b) => b?.bone === hand)!.worldPosition;
    const distance: number = AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(point, wrist));
    assert.ok(distance > 0.02 && distance < 0.2, `${pin} ${distance}`);
    // A rigid translation of the hand carries the socket by the same vector.
    const by: IAutoMovieVector3 = { x: 0.4, y: -0.1, z: 2 };
    assert.ok(near(at(shifted(bones, by)), AutoMovieEngineVector3.add(point, by)), pin);
  }
});

test("refuses a rig without the pinned bone", async () => {
  const body = await humanFixtureBody("m-average");
  const empty = [] as unknown as IAutoMovieResolvedBones;
  assert.throws(() => prepareExerciseKeyAt(body, "hips")(empty), /no bone hips/);
  assert.throws(() => prepareExerciseKeyAt(body, "gripLeft")(empty), /no bone/);
});
