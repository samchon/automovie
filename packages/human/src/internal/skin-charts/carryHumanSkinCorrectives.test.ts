import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import { expect, it } from "vitest";

import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

const empty: IAutoMovieMeshSkinCorrectives.IRows = {
  starts: new Uint32Array(1),
  columns: new Uint32Array(0),
  values: new Float32Array(0),
};
const correctives: IAutoMovieMeshSkinCorrectives = {
  network: { vertices: 9, hidden: empty, output: empty, blend: empty },
  joints: [],
  swings: [],
  turns: [],
  moved: [1, 3],
  corners: [0, 1, 2, 6, 7, 8],
  shares: [0.5, 0.25, 0.25, 1, 0, 0],
};

it("a copy of a moved vertex moves as its source, and one nothing moves stays out", () => {
  const { moved, corners, shares }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [0, 1, 2, 3, 3, 0, 1]);
  expect(Array.from(moved)).toEqual([1, 3, 4, 6]);
  expect(Array.from(corners)).toEqual([0, 1, 2, 6, 7, 8, 6, 7, 8, 0, 1, 2]);
  expect(Array.from(shares)).toEqual([0.5, 0.25, 0.25, 1, 0, 0, 1, 0, 0, 0.5, 0.25, 0.25]);
});

it("a copy keeps its source's reflected place too, and a skin without them gains none", () => {
  const sources: number[] = [3, 1, 3];
  const { reflection }: IAutoMovieMeshSkinCorrectives = carryHumanSkinCorrectives({
    ...correctives, reflection: { corners: [3, 4, 5, 0, 1, 8], shares: [0, 1, 0, 0.5, 0.5, 0] },
  }, sources);
  expect(Array.from(reflection!.corners)).toEqual([0, 1, 8, 3, 4, 5, 0, 1, 8]);
  expect(Array.from(reflection!.shares)).toEqual([0.5, 0.5, 0, 0, 1, 0, 0.5, 0.5, 0]);
  expect("reflection" in carryHumanSkinCorrectives(correctives, sources)).toBe(false);
});

it("a dropped vertex leaves the list and the kept one takes its new number", () => {
  const { moved, corners }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [2, 3]);
  expect(Array.from(moved)).toEqual([1]);
  expect(Array.from(corners)).toEqual([6, 7, 8]);
});
