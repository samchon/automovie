import type {
  AutoMovieHumanoidBone,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { deriveHumanSkinFolds } from "./deriveHumanSkinFolds";

/** A closed box from (-0.2, 0, -1) to (0.3, 2, 1), facing outward. */
const POSITIONS: number[] = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((c: number): number[] => [
  (c & 1) === 0 ? -0.2 : 0.3,
  (c & 2) === 0 ? 0 : 2,
  (c & 4) === 0 ? -1 : 1,
]);
const INDICES: number[] = [
  0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4,
  2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6,
];
/** A quarter turn about +Z. */
const TURNED: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

function bones(): IAutoMovieResolvedBone[] {
  const places: [AutoMovieHumanoidBone, number, number, number][] = [
    ["hips", 0, 1, 0],
    ["chest", 0, 1.3, 0],
  ];
  for (const [side, sign] of [["left", -1], ["right", 1]] as const)
    places.push(
      [`${side}UpperArm`, 0.04, 1.5, 0.3 * sign],
      [`${side}LowerArm`, 0.04, 1.2, 0.3 * sign],
      [`${side}UpperLeg`, 0.02, 0.9, 0.12 * sign],
      [`${side}LowerLeg`, 0.01, 0.5, 0.12 * sign],
      [`${side}Foot`, 0.01, 0.1, 0.12 * sign],
    );
  return places.map(([bone, x, y, z]): IAutoMovieResolvedBone => ({
    bone,
    localRotation: TURNED,
    worldPosition: { x, y, z },
    worldRotation: TURNED,
  }));
}

function derive(
  coincident: Int32Array,
  rest: IAutoMovieResolvedBone[] = bones(),
): IAutoMovieMeshSkinCorrectives.IFolds {
  return deriveHumanSkinFolds(
    { positions: POSITIONS, indices: INDICES, coincident },
    rest,
  );
}

const ALONE: Int32Array = Int32Array.from({ length: 36_878 }, (_, v): number => v);

describe("deriveHumanSkinFolds", (): void => {
  test("each fold lies where its joint meets the skin in the fold's direction", (): void => {
    const { places } = derive(ALONE);
    const expected: [number, number, number][] = [[0, 0, 0]];
    for (const sign of [-1, 1])
      expected.push(
        [0.04, 0, 0.3 * sign],
        [-0.2, 0.5, 0.12 * sign],
        [0.3, 0.9, 0.12 * sign],
      );
    assert.equal(places.length, expected.length);
    places.forEach(({ center }, i: number): void =>
      [center.x, center.y, center.z].forEach((x: number, k: number): void =>
        assert.ok(Math.abs(x - expected[i]![k]!) < 1e-12, `fold ${i}, axis ${k}`),
      ),
    );
  });

  test("a fold is worked by its limb's direction in the limb's own frame", (): void => {
    const { places } = derive(ALONE);
    assert.deepEqual(
      places.map(({ swings }) => swings.map(({ bone, parent }) => `${bone} ${parent}`)),
      [
        ["leftUpperLeg hips", "rightUpperLeg hips"],
        ...(["left", "right"] as const).flatMap((side) => [
          [`${side}UpperArm chest`],
          [`${side}LowerLeg ${side}UpperLeg`],
          [`${side}UpperLeg hips`],
        ]),
      ],
    );
    // The arm hangs along -Y, which the quarter turn takes back to -X.
    const { x, y, z } = places[1]!.swings[0]!.axis;
    assert.ok(Math.hypot(x + 1, y, z) < 1e-12);
  });

  test("a fold reaches as far as its limb is thick and long", (): void => {
    const half: IAutoMovieResolvedBone[] = bones().map((bone) => ({
      ...bone,
      worldPosition: {
        x: bone.worldPosition.x / 2,
        y: bone.worldPosition.y / 2,
        z: bone.worldPosition.z / 2,
      },
    }));
    const small = deriveHumanSkinFolds(
      { positions: POSITIONS.map((x: number): number => x / 2), indices: INDICES, coincident: ALONE },
      half,
    );
    derive(ALONE).places.forEach(({ radius }, i: number): void => {
      const other = small.places[i]!.radius;
      for (const k of ["x", "y", "z"] as const) {
        assert.ok(radius[k] > 0);
        assert.ok(Math.abs(other[k] - radius[k] / 2) < 1e-12, `fold ${i}, axis ${k}`);
      }
    });
    // A longer shin stretches the fold behind the knee along it alone.
    const long: IAutoMovieResolvedBone[] = bones().map((bone) =>
      bone.bone === "leftFoot"
        ? { ...bone, worldPosition: { ...bone.worldPosition, y: -0.3 } }
        : bone,
    );
    const knee = derive(ALONE).places[2]!.radius;
    const stretched = derive(ALONE, long).places[2]!.radius;
    assert.ok(Math.abs(stretched.y - 2 * knee.y) < 1e-12);
    assert.deepEqual([stretched.x, stretched.z], [knee.x, knee.z]);
  });

  test("the passes grow with the skin's own places", (): void => {
    assert.equal(derive(ALONE).passes, 36);
    // Two copies of each place are one.
    assert.equal(derive(ALONE.map((v: number): number => v - (v % 2))).passes, 18);
    assert.equal(derive(ALONE.subarray(0, 8)).passes, 1);
  });

  test("a skin that leaves a joint out and a rest without a bone are refused", (): void => {
    const rest: IAutoMovieResolvedBone[] = bones();
    assert.throws((): unknown => derive(ALONE, rest.slice(0, -1)), /rightFoot/u);
    rest[0] = { ...rest[0]!, worldPosition: { x: 3, y: 1, z: 0 } };
    assert.throws((): unknown => derive(ALONE, rest), /outside the skin/u);
  });
});
