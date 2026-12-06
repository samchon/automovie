import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";

import { exerciseKeyPosed } from "./exerciseKeyPosed";
import { prepareExerciseKeyFrom } from "./prepareExerciseKeyFrom";
import { prepareExerciseKeyMean } from "./prepareExerciseKeyMean";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const TOLERANCE: number = 1e-9;

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b)) <= TOLERANCE;
}

test("averages the bones' displayed origins", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = exerciseKeyPosed(prepareExerciseKeyFrom(body)({ pitch: 30 }, { knee: 50 }), 40);
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
  );
  const at = (bone: "leftFoot" | "rightFoot" | "hips"): IAutoMovieVector3 =>
    bones.find((b) => b?.bone === bone)!.worldPosition;
  const expected: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(AutoMovieEngineVector3.add(at("leftFoot"), at("rightFoot")), at("hips")),
    1 / 3,
  );
  const mean = prepareExerciseKeyMean(body, ["leftFoot", "rightFoot", "hips"]);
  // From the caller's resolved map and from the reader's own raw trunk read.
  assert.ok(near(mean(posture, bones), expected));
  assert.ok(near(mean(posture), expected));
});

test("reads one pin's own place", async () => {
  const body = await humanFixtureBody("m-average");
  const posture = exerciseKeyPosed(prepareExerciseKeyFrom(body)({}, {}), 0);
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
  );
  assert.ok(near(prepareExerciseKeyMean(body, ["head"])(posture, bones), bones.find((b) => b?.bone === "head")!.worldPosition));
});
