import type {
  IAutoMovieBuiltElement,
  IAutoMovieTravelMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { applyTravel } from "./applyTravel";
import { travelDelta } from "./travelDelta";

const ELEMENTS = [{ id: "frame" }, { id: "leaf" }, { id: "car" }] as IAutoMovieBuiltElement[];

const slide = (y: number): IAutoMovieTravelMotion =>
  ({ kind: "prismatic", axis: { x: 1 - y, y, z: 0 }, min: 0, max: 6 }) as IAutoMovieTravelMotion;

test("a leaf and a car take their travel by one law, and what has no value rests", (): void => {
  const deltas: (number[] | undefined)[] = [];
  applyTravel(
    ELEMENTS,
    [
      { id: "p", element: "leaf", motion: slide(0) },
      { id: "q", element: "frame", motion: slide(0) },
      { id: "r", element: "ghost", motion: slide(0) },
    ],
    new Map([["p", 0.5], ["r", 1]]),
    deltas,
  );
  applyTravel(ELEMENTS, [{ id: "cab", element: "car", motion: slide(1) }], new Map([["cab", 3]]), deltas);
  assert.equal(deltas.length, 3);
  assert.equal(deltas[0], undefined);
  assert.deepEqual(deltas[1], travelDelta(slide(0), 0.5));
  assert.deepEqual(deltas[2], travelDelta(slide(1), 3));
});
