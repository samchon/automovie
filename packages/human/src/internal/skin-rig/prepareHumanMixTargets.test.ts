import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanFoldSheet } from "../test/skin-rig/createHumanFoldSheet";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import { prepareHumanMixTargets } from "./prepareHumanMixTargets";
import { prepareHumanSkinPoser } from "./prepareHumanSkinPoser";
import { weighHumanExpression } from "./weighHumanExpression";

type Sheet = ReturnType<typeof createHumanFoldSheet>;

const SHEET: Sheet = createHumanFoldSheet();
const COUNT: number = SHEET.positions.length / 3;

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
    accuracy: HUMAN_SKIN_ACCURACY,
    mesh: {
      positions: SHEET.positions, normals: SHEET.normals, indices: SHEET.indices, uvs: null, targets,
      skin: { joints: ["head"], method: "linear", boneIndices: new Array<number>(4 * COUNT).fill(0), weights },
    },
    rig: prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: [{ id: "head", mass: null, solids: [] }],
        channels: Object.keys(presses).map((id) => ({
          id, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }),
    channels: [],
    vertices: SHEET.indices,
    seen: new Uint8Array(COUNT).fill(1),
    held: new Uint8Array(COUNT),
    shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(SHEET),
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
function drivers({ weight }: IAutoMovieMeshMorphTarget): string[] {
  return weight!.factors.map(({ coordinate }): string => coordinate.of);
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
      weight: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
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

  test("asks nothing of two ways of one jaw", (): void => {
    assert.deepEqual(correct({ jawForward: [1, 0.7], jawLeft: [-1, 0.6] }).correctives, []);
  });

  test("keeps raiseTogether on empty moved-face intersections and produces identical corrective arrays", (): void => {
    // Two disjoint base expressions (moving opposite outer edges) plus a combination target driven by both.
    const leftEdge: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft",
      indices: [0],
      positions: [0.0005, 0, 0],
      normals: null,
    };
    const rightEdge: IAutoMovieMeshMorphTarget = {
      name: "noseSneerLeft",
      indices: [30],
      positions: [-0.0005, 0, 0],
      normals: null,
    };
    const combined: IAutoMovieMeshMorphTarget = {
      name: "browDownLeft_noseSneerLeft",
      ...SHEET.press(1, 0.9),
      weight: { factors: ["browDownLeft", "noseSneerLeft"].map(weighHumanExpression) },
    };
    const posedCalls: string[][] = [];
    const baseRig = prepareHumanSkinPoser({
      rig: {
        type: "rig",
        id: "head",
        links: [{ id: "head", mass: null, solids: [] }],
        channels: ["browDownLeft", "noseSneerLeft"].map((id) => ({
          id, unit: "share", range: { least: 0, most: 1 }, rest: 0,
        })),
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const weights: number[] = new Array<number>(4 * COUNT).fill(0);
    for (let v: number = 0; v < COUNT; ++v) weights[4 * v] = 1;
    prepareHumanMixTargets({
      accuracy: HUMAN_SKIN_ACCURACY,
      mesh: {
        positions: SHEET.positions,
        normals: SHEET.normals,
        indices: SHEET.indices,
        uvs: null,
        targets: [leftEdge, rightEdge, combined],
        skin: { joints: ["head"], method: "linear", boneIndices: new Array<number>(4 * COUNT).fill(0), weights },
      },
      rig: {
        ...baseRig,
        place: (values) => {
          posedCalls.push(values.map(({ coordinate }) => coordinate.of));
          return baseRig.place(values);
        },
      },
      channels: [],
      vertices: SHEET.indices,
      seen: new Uint8Array(COUNT).fill(1),
      held: new Uint8Array(COUNT),
      shape: AutoMovieGeometryMeshInspectionOperations.prepareMorphTargetShape(SHEET),
    });
    // Even though browDownLeft and noseSneerLeft have an empty face intersection, raiseTogether still triggers posing the pair.
    assert.ok(
      posedCalls.some((names) => names.length === 2 && names.includes("browDownLeft") && names.includes("noseSneerLeft")),
    );

    // Deterministic repeatability of corrective arrays across identical runs.
    const first = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    const second = correct({ browDownLeft: [1, 0.7], noseSneerLeft: [-1, 0.6] }).correctives;
    assert.deepEqual(first, second);
  });
});
