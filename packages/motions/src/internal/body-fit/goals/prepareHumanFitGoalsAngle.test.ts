import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitGoalsAngle } from "./prepareHumanFitGoalsAngle";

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

describe("prepareHumanFitGoalsAngle", () => {
  const points: IAutoMovieMotionHumanFitGoals.IAngle["points"] = [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]];

  test("reads the included angle at the vertex", () => {
    const read = prepareHumanFitGoalsAngle({ points, degrees: { type: "exact", value: 90 } });
    const square = bonesAt({ leftUpperLeg: { x: 0, y: 1, z: 0 }, leftLowerLeg: { x: 0, y: 0.5, z: 0 }, leftFoot: { x: 0, y: 0.5, z: 0.4 } });
    assert.ok(Math.abs(read(square) - Math.PI / 2) < 1e-15);
    const straight = bonesAt({ leftUpperLeg: { x: 0, y: 1, z: 0 }, leftLowerLeg: { x: 0, y: 0.5, z: 0 }, leftFoot: { x: 0, y: 0.1, z: 0 } });
    assert.equal(read(straight), Math.PI);
    const third = bonesAt({ leftUpperLeg: { x: 1, y: 0, z: 0 }, leftLowerLeg: { x: 0, y: 0, z: 0 }, leftFoot: { x: 0.5, y: Math.sqrt(3) / 2, z: 0 } });
    assert.ok(Math.abs(read(third) - Math.PI / 3) < 1e-15);
  });

  test("defers a refused bound to the first read", () => {
    const read = prepareHumanFitGoalsAngle({ points, degrees: { type: "exact", value: 200 } });
    assert.throws(() => read([]));
  });
});
