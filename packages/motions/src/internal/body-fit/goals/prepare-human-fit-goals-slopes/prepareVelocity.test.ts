import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareVelocity } from "./prepareVelocity";

function bonesAt(places: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>>): IAutoMovieResolvedBone[] {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, worldPosition] of Object.entries(places) as [AutoMovieHumanoidBone, IAutoMovieVector3][])
    bones[AutoMovieEngineBoneIndex[bone]] = {
      bone,
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldPosition,
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  return bones;
}

describe("prepareVelocity", () => {
  const bones = bonesAt({ leftShoulder: { x: 0.2, y: 1.4, z: 0 }, rightShoulder: { x: -0.2, y: 1.4, z: 0 } });
  const landmark = [{ bone: "leftShoulder" }, { bone: "rightShoulder" }] as const;

  test("moves a landmark at the mean of its points' velocities", () => {
    // Only the left shoulder moves: the midpoint moves at half its velocity.
    const at = prepareVelocity(landmark, [["leftShoulder"]])(bones);
    assert.deepEqual(at({ linear: { x: 2, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftShoulder"] }, 0), { x: 1, y: 0, z: 0 });
  });

  test("turns each point about the origin under a rotation", () => {
    // (0, 0, 1) × p = (-p.y, p.x, 0); the mean of both shoulders is (-1.4, 0, 0).
    const at = prepareVelocity(landmark, [null])(bones);
    const v = at({ linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 1 }, moves: null }, 0);
    assert.ok(Math.abs(v.x + 1.4) < 1e-15 && Math.abs(v.y) < 1e-15 && v.z === 0);
  });
});
