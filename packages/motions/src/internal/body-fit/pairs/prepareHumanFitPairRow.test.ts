import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBodyFitRowsReading } from "../IHumanBodyFitRowsReading";
import { prepareHumanFitPairGap } from "./prepareHumanFitPairGap";
import { prepareHumanFitPairRow } from "./prepareHumanFitPairRow";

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

describe("prepareHumanFitPairRow", () => {
  const pair = {
    a: { bone: "leftLowerArm", end: "leftHand", radius: 0.04 },
    b: { bone: "leftUpperLeg", end: "leftLowerLeg", radius: 0.08 },
  } as const;
  const places: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> = {
    leftLowerArm: { x: 0.3, y: 1.1, z: 0.1 },
    leftHand: { x: 0.25, y: 0.85, z: 0.15 },
    leftUpperLeg: { x: 0.1, y: 0.95, z: 0 },
    leftLowerLeg: { x: 0.1, y: 0.5, z: 0.05 },
  };
  function reading(bones: IAutoMovieResolvedBone[]): IHumanBodyFitRowsReading {
    return {
      parts: [], members: [], points: [], turns: [], lows: [], owners: [], heights: [], spots: [], of: [],
      bones,
      angles: [],
      written: { root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} },
    };
  }
  // Variable 0 carries the forearm and hand along -x, variable 1 the thigh and shank along +z.
  const motions: IAutoMovieMotionHumanJacobian.IMotion[] = [
    { linear: { x: -1, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftLowerArm", "leftHand"] },
    { linear: { x: 0, y: 0, z: 1 }, angular: { x: 0, y: 0, z: 0 }, moves: ["leftUpperLeg", "leftLowerLeg"] },
  ];
  const units: number[] = [0.01, 0.02];
  const row = prepareHumanFitPairRow({ units, index: [4, 7] }, motions.map((m) => m.moves), pair, 0.003, 1000);

  test("keeps the gap above its band, its slopes the gap's change per variable unit in millimetres", () => {
    const at = reading(bonesAt(places));
    const read = row({ at, motions, price: 5 });
    const gap = prepareHumanFitPairGap(pair);
    const distance: number = gap(at.bones).distance;
    assert.equal(read.row.key, "pair:leftLowerArm:leftUpperLeg");
    assert.deepEqual(read.row.index, [4, 7]);
    assert.equal(read.row.l, (-distance - 0.003) * 1000);
    assert.equal(read.row.u, Infinity);
    assert.equal(read.row.weight, 5);
    const h: number = 1e-7;
    motions.forEach((m, j: number): void => {
      const moved: Partial<Record<AutoMovieHumanoidBone, IAutoMovieVector3>> = {};
      for (const [bone, p] of Object.entries(places) as [AutoMovieHumanoidBone, IAutoMovieVector3][])
        moved[bone] = m.moves!.includes(bone) ? { x: p.x + h * m.linear.x, y: p.y + h * m.linear.y, z: p.z + h * m.linear.z } : p;
      const slope: number = ((gap(bonesAt(moved)).distance - distance) / h) * units[j]! * 1000;
      assert.ok(Math.abs(read.row.coef[j]! - slope) < 1e-4, `variable ${j}`);
    });
  });

  test("reads the step's own gap without measuring and any other reading afresh", () => {
    const at = reading(bonesAt(places));
    const read = row({ at, motions, price: 5 }, { distance: 0.25, a: { x: 1, y: 0, z: 0 }, b: { x: 0, y: 0, z: 0 } });
    assert.equal(read.f(at), 0.25);
    const other = reading(bonesAt({ ...places, leftHand: { x: 0.6, y: 0.85, z: 0.15 }, leftLowerArm: { x: 0.6, y: 1.1, z: 0.1 } }));
    assert.equal(read.f(other), prepareHumanFitPairGap(pair)(other.bones).distance);
  });
});
