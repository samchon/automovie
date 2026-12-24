import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanBodyCorrectiveTemplate } from "../../body-correctives/readHumanBodyCorrectiveTemplate";
import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";

/** Rows of template vertices and their shares in 65,535ths. */
function rows(
  table: readonly (readonly (readonly [vertex: number, units: number])[])[],
): IAutoMovieMeshSkinCorrectives.IRows {
  const starts: number[] = [0];
  for (const row of table) starts.push(starts.at(-1)! + row.length);
  return {
    starts: Uint32Array.from(starts),
    columns: Uint32Array.from(table.flat(), ([vertex]): number => vertex),
    values: Float32Array.from(table.flat(), ([, units]): number => units / 65_535),
  };
}

test("corrective transfer keeps residual motion and sparse vertex order", (): void => {
  const { network } = readHumanBodyCorrectiveTemplate();
  const last: number = network.vertices - 1;
  const binding: IAutoMovieMeshSkinCorrectives = {
    network,
    joints: [],
    swings: [],
    turns: [],
    scales: [0.5, 1.25],
    carriers: ["hips", "leftLowerArmTwist2"],
    moved: Uint32Array.of(0, 7, 8),
    places: rows([
      [[3, 65_535]],
      [
        [5, 100],
        [1, 200],
        [9, 300],
        [2, 400],
      ],
      [[last, 1]],
    ]),
  };
  const stored = storeHumanSkinCorrectives(binding, 9);
  assert.deepEqual(stored.movedBits, Uint8Array.of(129, 1));
  assert.deepEqual(restoreHumanSkinCorrectives(stored, 9), binding);
  for (const moved of [[0, 0, 8], [0, 8, 7], [0, 7, 9]])
    assert.throws(() => storeHumanSkinCorrectives({ ...binding, moved }, 9));
  for (const row of [
    // Nothing, more than one in all, and a vertex past the template.
    [],
    [[3, 1], [4, 65_535]],
    [[last + 1, 1]],
  ] as const)
    assert.throws(() =>
      storeHumanSkinCorrectives(
        { ...binding, places: rows([row, [[1, 1]], [[1, 1]]]) },
        9,
      ),
    );
  for (const damage of [
    { followedLengths: Uint8Array.of(1, 3, 1) },
    { followedLengths: Uint8Array.of(0, 5, 1) },
    { followedShares: Uint16Array.of(0, 100, 200, 300, 400, 1) },
    { followedShares: Uint16Array.of(1, 65_535, 1, 1, 1, 1) },
    { followedVertices: Uint16Array.of(last + 1, 5, 1, 9, 2, last) },
    { reflectedRows: Uint32Array.of(0, 1, 3) },
  ])
    assert.throws(() => restoreHumanSkinCorrectives({ ...stored, ...damage }, 9));
});

test("the rows of the reflected vertices survive the archive", (): void => {
  // The network moves the last vertex through its reflection alone.
  const binding: IAutoMovieMeshSkinCorrectives = {
    network: readHumanBodyCorrectiveTemplate().network,
    joints: [],
    swings: [],
    turns: [],
    carriers: ["hips", "leftLowerArmTwist2"],
    moved: Uint32Array.of(2, 5),
    places: rows([
      [
        [7, 100],
        [8, 200],
      ],
      [],
    ]),
    reflection: Uint32Array.of(1, 0),
  };
  // The same skin without that vertex keeps its reflection's row at the end.
  const cut: IAutoMovieMeshSkinCorrectives = {
    ...binding,
    moved: Uint32Array.of(2),
    reflection: Uint32Array.of(1),
  };
  for (const each of [binding, cut])
    assert.deepEqual(
      restoreHumanSkinCorrectives(storeHumanSkinCorrectives(each, 6), 6),
      each,
    );
});
