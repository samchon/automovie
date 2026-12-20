import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePinLegs } from "./preparePinLegs";
import { pinStance } from "./pinStance";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

test("pins one support run and refuses mismatched clocks", () => {
  const input = {
    legs: [{ foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" }] as const,
    groundAt: () => 0,
    tolerance: 0.02,
    times: [0, 0.5, 1],
    resolved: [foot(1, 0.3), foot(1, 0.01), foot(1, 0.01)],
  };
  const result = pinStance({ ...input, legs: [...input.legs] });
  assert.ok(result.success);
  assert.deepEqual(result.value.plants.map((p) => [p.start, p.end, p.position]),
    [[0.5, 1, { x: 1, y: 0, z: 0 }]]);
  assert.ok(!pinStance({ ...input, legs: [...input.legs], times: [0] }).success);
});

const index = BONE_INDEX.leftFoot;

describe("pinStance on timed support", () => {
  test("retains opening pins until the support changes and distinguishes swing touchdown", () => {
    const pin = preparePinLegs({
      legs: [{ foot: "leftFoot", upper: "leftUpperLeg", lower: "leftLowerLeg" }],
      groundAt: (): never => {
        throw new Error("Timed support owns this ground lookup.");
      },
      support: {
        boundaries: [0.5, 0.25],
        at: (t, point) => t < 0.5 ? 0 : point.x < 1 ? null : 0.25,
      },
      tolerance: 0,
    })([0, 0.125, 0.25, 0.5, 0.625, 0.75, 1]);
    const samples = [
      foot(0, 0),
      foot(0.125, 0),
      foot(0.25, 0),
      foot(1.125, 0.25),
      foot(1.25, 0.5),
      foot(1.5, 0.25),
      foot(2, 0.25),
    ];
    const opening: IAutoMovieVector3[] = [];
    opening[index] = { x: -0.25, y: 0, z: 0 };
    const result = pin(samples, opening);
    assert.deepEqual(
      result.plants.map(({ foot, start, end }) => [foot, start, end]),
      [
        ["leftFoot", 0, 0.25],
        ["leftFoot", 0.5, 0.5],
        ["leftFoot", 0.75, 1],
      ],
    );
    for (const [i, x, y] of [
      [0, -0.25, 0],
      [1, -0.25, 0],
      [2, -0.25, 0],
      [3, 1.125, 0.25],
      [5, 1.5, 0.25],
      [6, 1.5, 0.25],
    ] as const)
      assert.ok(vclose(result.targets[i]![index]!, { x, y, z: 0 }, 1e-12));
    assert.equal(result.targets[4]![index], undefined);
    assert.equal(result.plants[0]!.touchdown, undefined);
    assert.equal(result.plants[1]!.touchdown, undefined);
    // Foot moves (+0.25, -0.25, 0) in the 0.125 s approaching real touchdown.
    assert.ok(vclose(result.plants[2]!.touchdown!, { x: 2, y: -2, z: 0 }, 1e-12));

    const noOpening = pin(samples);
    assert.ok(vclose(noOpening.plants[0]!.position, { x: 0, y: 0, z: 0 }, 1e-12));
    assert.deepEqual(pin(samples, opening), result);
  });
});

function foot(x: number, y: number): IAutoMovieResolvedBones {
  const resolved: IAutoMovieResolvedBone[] = [];
  resolved[index] = {
    bone: "leftFoot",
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x, y, z: 0 },
  };
  return resolved;
}
