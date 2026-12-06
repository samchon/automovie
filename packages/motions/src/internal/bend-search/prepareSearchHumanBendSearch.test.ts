import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPose } from "@automovie/motions";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import { humanBendSearchStrained } from "./humanBendSearchStrained";
import { prepareSearchHumanBendSearch } from "./prepareSearchHumanBendSearch";

/** Wrist offsets from the right shoulder, world metres. */
const OFFSETS: readonly (readonly [number, number, number])[] = [
  [-0.25, -0.3, 0.25],
  [-0.1, -0.35, 0.3],
  [0, -0.2, 0.4],
  [0.1, -0.45, 0.2],
  [-0.3, -0.1, 0.3],
  [0, 0, 0.45],
];

/** Hand rotations from rest. */
const ROTATIONS: readonly IAutoMovieQuaternion[] = [
  AutoMovieEngineQuaternion.identity(),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(60),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-45),
];

describe("prepareSearchHumanBendSearch", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const standing: IAutoMovieMotionHumanPosture = context.entry.posture;
  const resolve = AutoMovieMotionHumanPose.prepareResolve(context);
  const read = body.poseResolution.prepareBones(["rightUpperArm", "rightLowerArm"]);
  const shoulder: IAutoMovieVector3 =
    read.map(resolve(standing))[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const search = prepareSearchHumanBendSearch(body, "right")({ posture: standing });

  // Round trip: the fit, told the admitted elbow (`elbow: "placed"`),
  // composes the forearm from the same elbow and hand rotation the search
  // read, so the two world rotations coincide.
  test("admits an elbow whose forearm is the one the posture fit places there", () => {
    let compared: number = 0;
    for (const offset of OFFSETS)
      for (const rotation of ROTATIONS) {
        const point: IAutoMovieVector3 = {
          x: shoulder.x + offset[0],
          y: shoulder.y + offset[1],
          z: shoulder.z + offset[2],
        };
        const found: IHumanBendSearchCandidate | string = search({ point, rotation }, () => humanBendSearchStrained);
        if (typeof found === "string" || found.overshoot !== 0) continue;
        const bones: IAutoMovieResolvedBones = read.map(
          resolve({
            ...standing,
            limbs: { ...standing.limbs, rightArm: { point, rotation, bend: found.elbow, elbow: "placed" } },
          }),
        );
        const forearm: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex.rightLowerArm]!;
        if (AutoMovieEngineVector3.distance(forearm.worldPosition, found.elbow) > 1e-3) continue;
        ++compared;
        const angle: number = AutoMovieEngineQuaternion.angle(
          AutoMovieEngineQuaternion.normalize(forearm.worldRotation),
          AutoMovieEngineQuaternion.normalize(found.forearm),
        );
        assert.ok(angle <= 1e-6, `offset ${offset.join()} angle ${angle}`);
      }
    // The grid holds places the fit takes, so the comparison is not vacuous.
    assert.ok(compared > 0);
  });
});
