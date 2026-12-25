import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import { expect, it } from "vitest";

import { carryHumanSkinCorrectives } from "./carryHumanSkinCorrectives";

const correctives: IAutoMovieMeshSkinCorrectives = { moved: [1, 3], folds: [] };

it("a copy of a moved vertex moves as its source, and one nothing moves stays out", () => {
  const { moved, folds }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [0, 1, 2, 3, 3, 0, 1]);
  expect(Array.from(moved)).toEqual([1, 3, 4, 6]);
  expect(folds).toBe(correctives.folds);
});

it("a dropped vertex leaves the list and the kept one takes its new number", () => {
  const { moved }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [2, 3]);
  expect(Array.from(moved)).toEqual([1]);
});
