import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitPairGap } from "./prepareHumanFitPairGap";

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

describe("prepareHumanFitPairGap", () => {
  const gap = prepareHumanFitPairGap({
    a: { bone: "leftLowerArm", end: "leftHand", radius: 0.04 },
    b: { bone: "leftUpperLeg", end: "leftLowerLeg", radius: 0.08 },
  });

  test("measures the surfaces' distance as the axes' less both radii", () => {
    // Two parallel vertical axes 0.5 m apart: 0.5 - 0.04 - 0.08.
    const g = gap(bonesAt({
      leftLowerArm: { x: 0.5, y: 1.2, z: 0 },
      leftHand: { x: 0.5, y: 0.9, z: 0 },
      leftUpperLeg: { x: 0, y: 1, z: 0 },
      leftLowerLeg: { x: 0, y: 0.5, z: 0 },
    }));
    assert.ok(Math.abs(g.distance - 0.38) < 1e-15);
    assert.equal(g.a.x, 0.5);
    assert.equal(g.b.x, 0);
    assert.equal(g.a.y, g.b.y);
  });

  test("goes negative where the capsules overlap", () => {
    // Crossing axes: the axes meet, so the surfaces overlap by both radii.
    const g = gap(bonesAt({
      leftLowerArm: { x: -0.2, y: 0.8, z: 0 },
      leftHand: { x: 0.2, y: 0.8, z: 0 },
      leftUpperLeg: { x: 0, y: 1, z: 0 },
      leftLowerLeg: { x: 0, y: 0.5, z: 0 },
    }));
    assert.ok(Math.abs(g.distance + 0.12) < 1e-15);
  });
});
