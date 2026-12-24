import type {
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFoldSheet } from "../test/skin-rig/createHumanFoldSheet";
import { prepareHumanExpression } from "./prepareHumanExpression";
import { prepareHumanMixTargets } from "./prepareHumanMixTargets";
import { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";
import { weighHumanExpression } from "./weighHumanExpression";

type Sheet = ReturnType<typeof createHumanFoldSheet>;

const SHEET: Sheet = createHumanFoldSheet();
const COUNT: number = SHEET.coincident.length;
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const BONES: IAutoMovieResolvedBone[] = [
  { bone: "head", worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: STILL, localRotation: STILL },
];
const SKELETON: IAutoMovieSkeleton = { id: "head", bones: [] } as unknown as IAutoMovieSkeleton;

/** The correctives of a sheet on the head under some presses, each with its depth in millimetres. */
function correct(
  presses: Readonly<Record<string, readonly [side: 1 | -1, depth: number]>>,
  combined: readonly IAutoMovieMeshMorphTarget[] = [],
): {
  targets: IAutoMovieMeshMorphTarget[];
  correctives: IAutoMovieMeshMorphTarget[];
} {
  const targets: IAutoMovieMeshMorphTarget[] = Object.entries(presses).map(
    ([name, [side, depth]]): IAutoMovieMeshMorphTarget => ({ name, ...SHEET.press(side, depth) }),
  );
  targets.push(...combined);
  const weights: number[] = new Array<number>(4 * COUNT).fill(0);
  for (let v: number = 0; v < COUNT; ++v) weights[4 * v] = 1;
  const correctives: IAutoMovieMeshMorphTarget[] = prepareHumanMixTargets({
    mesh: {
      positions: SHEET.positions, normals: SHEET.normals, indices: SHEET.indices, uvs: null, targets,
      skin: { joints: ["head"], method: "linear", boneIndices: new Array<number>(4 * COUNT).fill(0), weights },
    },
    skeleton: SKELETON,
    restBones: BONES,
    resolve: (): IAutoMovieResolvedBone[] => BONES,
    follow: (pose: IAutoMoviePose): IAutoMoviePose => pose,
    express: prepareHumanExpression(SKELETON, {}),
    channels: [],
    coincident: SHEET.coincident,
    vertices: SHEET.coincident,
    seen: new Uint8Array(COUNT).fill(1),
    held: new Uint8Array(COUNT),
    shape: prepareHumanSkinTargetShape(SHEET),
  });
  return { targets, correctives };
}

/** Width of the gap that the presses close, millimetres, in each row of the sheet. */
function gaps(...targets: readonly IAutoMovieMeshMorphTarget[]): number[] {
  const x: number[] = Array.from({ length: COUNT }, (_: unknown, v: number): number => SHEET.positions[3 * v]!);
  for (const { indices, positions } of targets)
    indices!.forEach((v: number, row: number): void => { x[v]! += positions[3 * row]!; });
  return Array.from({ length: COUNT / 31 }, (_: unknown, row: number): number => 1000 * (x[31 * row + 16]! - x[31 * row + 15]!));
}

/** The names that drive a corrective. */
function drivers({ driver }: IAutoMovieMeshMorphTarget): (string | null)[] {
  return driver!.factors.map((factor): string | null => factor.type === "expression" ? factor.target : null);
}

describe("prepareHumanMixTargets", (): void => {
  test("opens what two expressions fold together, by the product of their weights", (): void => {
    const { targets, correctives } = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] });
    assert.deepEqual(correctives.map(drivers), [["browDownLeft", "noseSneerLeft"]]);
    assert.ok(Math.max(...gaps(...targets)) < -0.29);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
    // The sheet stays flat, so the corrective turns no normal.
    for (const value of correctives[0]!.normals!) assert.ok(Math.abs(value) < 1e-9);
  });

  test("leaves expressions alone that fold nothing together", (): void => {
    assert.deepEqual(correct({ browDownLeft: [1, 0.5], noseSneerLeft: [-1, 0.4] }).correctives, []);
  });

  test("opens a fold that only a combination shape of the two makes", (): void => {
    const presses: Parameters<typeof correct>[0] = { browDownLeft: [1, 0.2], noseSneerLeft: [-1, 0.2] };
    const combined: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft_noseSneerLeft", ...SHEET.press(1, 0.9),
      driver: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
    };
    assert.deepEqual(correct(presses).correctives, []);
    const { targets, correctives } = correct(presses, [combined]);
    assert.deepEqual(correctives.map(drivers), [["browDownLeft", "noseSneerLeft"]]);
    // The pair has a target of its own by now, and a name belongs to one target.
    assert.ok(targets.every(({ name }): boolean => name !== correctives[0]!.name));
    assert.ok(Math.max(...gaps(...targets)) < -0.29);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
  });

  test("takes both halves of an expression as one where only the two together fold", (): void => {
    const { targets, correctives } = correct({
      mouthPressLeft: [1, 0.35], mouthPressRight: [1, 0.35], mouthRollLower: [-1, 0.5],
    });
    assert.deepEqual(correctives.map(drivers), [["mouthPressLeft", "mouthPressRight", "mouthRollLower"]]);
    assert.ok(Math.min(...gaps(...targets, ...correctives)) > 0);
  });

  test("asks nothing of two visemes, which share one voice, nor of two ways of one jaw", (): void => {
    assert.deepEqual(correct({ viseme_PP: [1, 0.7], viseme_aa: [-1, 0.6] }).correctives, []);
    assert.deepEqual(correct({ jawForward: [1, 0.7], jawLeft: [-1, 0.6] }).correctives, []);
  });
});
