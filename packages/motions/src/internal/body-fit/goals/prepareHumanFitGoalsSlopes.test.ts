import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFitGoalsAngle } from "./prepareHumanFitGoalsAngle";
import { prepareHumanFitGoalsSlopes } from "./prepareHumanFitGoalsSlopes";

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

describe("prepareHumanFitGoalsSlopes", () => {
  const target: IAutoMovieMotionHumanFitGoals.IAngle = {
    points: [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]],
    degrees: { type: "exact", value: 90 },
  };
  const places: Record<"leftUpperLeg" | "leftLowerLeg" | "leftFoot", IAutoMovieVector3> = {
    leftUpperLeg: { x: 0.1, y: 1, z: 0.05 },
    leftLowerLeg: { x: 0.1, y: 0.55, z: 0.1 },
    leftFoot: { x: 0.12, y: 0.12, z: -0.05 },
  };
  // One translation per landmark bone and one rotation of the whole body.
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
    { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftFoot"] },
    { linear: { x: 1, y: 0.5, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftLowerLeg"] },
    { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0.3, y: 0, z: 1 }, moves: null },
  ];

  test("equals the included angle's change along each variable", () => {
    const rows: number[] = prepareHumanFitGoalsSlopes(motions.map((m) => m.moves), target)(bonesAt(places), motions);
    const angle = prepareHumanFitGoalsAngle(target);
    const before: number = angle(bonesAt(places));
    const h: number = 1e-7;
    motions.forEach((m, j: number): void => {
      const moved: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> = {};
      for (const [bone, p] of Object.entries(places) as [AutoMovieHumanoidBone, IAutoMovieVector3][]) {
        const carried: boolean = m.moves === null || m.moves.includes(bone);
        // A point's velocity is linear + angular × p.
        const w = m.angular;
        const v = carried
          ? { x: m.linear.x + w.y * p.z - w.z * p.y, y: m.linear.y + w.z * p.x - w.x * p.z, z: m.linear.z + w.x * p.y - w.y * p.x }
          : { x: 0, y: 0, z: 0 };
        moved[bone] = { x: p.x + h * v.x, y: p.y + h * v.y, z: p.z + h * v.z };
      }
      assert.ok(Math.abs((angle(bonesAt(moved)) - before) / h - rows[j]!) < 1e-5, `variable ${j}`);
    });
    // A whole-body rotation keeps every included angle.
    assert.ok(Math.abs(rows[2]!) < 1e-12);
  });

  test("refuses a straight starting configuration, whose bending plane is undefined", () => {
    const straight = bonesAt({ leftUpperLeg: { x: 0, y: 1, z: 0 }, leftLowerLeg: { x: 0, y: 0.5, z: 0 }, leftFoot: { x: 0, y: 0, z: 0 } });
    assert.throws(() => prepareHumanFitGoalsSlopes([null], target)(straight, [motions[2]!]));
  });
});
