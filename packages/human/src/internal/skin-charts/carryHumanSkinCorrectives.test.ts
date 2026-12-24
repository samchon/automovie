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
  carriers: [],
  moved: [1, 3],
  places: {
    starts: Uint32Array.of(0, 3, 4),
    columns: Uint32Array.of(0, 1, 2, 6),
    values: Float32Array.of(0.5, 0.25, 0.25, 1),
  },
};

it("a copy of a moved vertex moves as its source, and one nothing moves stays out", () => {
  const { moved, places }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [0, 1, 2, 3, 3, 0, 1]);
  expect(Array.from(moved)).toEqual([1, 3, 4, 6]);
  expect(Array.from(places.starts)).toEqual([0, 3, 4, 5, 8]);
  expect(Array.from(places.columns)).toEqual([0, 1, 2, 6, 6, 0, 1, 2]);
  expect(Array.from(places.values)).toEqual([0.5, 0.25, 0.25, 1, 1, 0.5, 0.25, 0.25]);
});

it("a copy keeps its source's reflected row too, and a skin without them gains none", () => {
  const reflected: IAutoMovieMeshSkinCorrectives = { ...correctives, reflection: [1, 0] };
  const { reflection }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(reflected, [3, 1, 3]);
  expect(Array.from(reflection!)).toEqual([1, 0, 1]);
  expect("reflection" in carryHumanSkinCorrectives(correctives, [3, 1, 3])).toBe(false);
});

it("the row of a dropped reflection stays after the moved vertices'", () => {
  const { moved, places, reflection }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives({ ...correctives, reflection: [1, 0] }, [3, 0, 3]);
  expect(Array.from(moved)).toEqual([0, 2]);
  expect(Array.from(reflection!)).toEqual([2, 2]);
  expect(Array.from(places.starts)).toEqual([0, 1, 2, 5]);
  expect(Array.from(places.columns)).toEqual([6, 6, 0, 1, 2]);
});

it("a dropped vertex leaves the list and the kept one takes its new number", () => {
  const { moved, places }: IAutoMovieMeshSkinCorrectives =
    carryHumanSkinCorrectives(correctives, [2, 3]);
  expect(Array.from(moved)).toEqual([1]);
  expect(Array.from(places.columns)).toEqual([6]);
});
