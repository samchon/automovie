import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanFitGoals, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitGoalsRays } from "./prepareHumanFitGoalsRays";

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

describe("prepareHumanFitGoalsRays", () => {
  const target: IAutoMovieMotionHumanFitGoals.IAngle = {
    points: [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]],
    degrees: { type: "exact", value: 90 },
  };

  test("reads both rays from the vertex landmark", () => {
    const rays = prepareHumanFitGoalsRays(target)(
      bonesAt({ leftUpperLeg: { x: 0, y: 1, z: 0 }, leftLowerLeg: { x: 0, y: 0.5, z: 0 }, leftFoot: { x: 0, y: 0.5, z: 0.4 } }),
    );
    assert.deepEqual(rays, [{ x: 0, y: 0.5, z: 0 }, { x: 0, y: 0, z: 0.4 }]);
  });

  test("refuses a ray of no length", () => {
    assert.throws(() =>
      prepareHumanFitGoalsRays(target)(
        bonesAt({ leftUpperLeg: { x: 0, y: 0.5, z: 0 }, leftLowerLeg: { x: 0, y: 0.5, z: 0 }, leftFoot: { x: 0, y: 0, z: 0 } }),
      ),
    );
  });
});
