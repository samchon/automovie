import type {
  IAutoMovieFootprintRing,
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { preparePropSupportProbes } from "./preparePropSupportProbes";

test("keeps footprint probe order and samples a hole rim", () => {
  const hole: IAutoMovieFootprintRing = square(1, 3, 7);
  const read = preparePropSupportProbes({
    polygon: { outer: square(-5, 5, 7), holes: [hole] },
    height: { anchor: { x: 0, y: 7, z: 0 } },
  });
  const intact: IAutoMoviePropBox = box(-4, -2);
  const atRim: IAutoMoviePropBox = box(2, 3);
  const first = read(intact);

  assert.deepEqual(first, [
    { x: -4, y: 0, z: -4 },
    { x: -2, y: 0, z: -4 },
    { x: -2, y: 0, z: -2 },
    { x: -4, y: 0, z: -2 },
    { x: -3, y: 0, z: -3 },
  ]);
  assert.deepEqual(read(box(1.5, 2.5)), []);
  assert.deepEqual(read(atRim), [
    { x: 3, y: 0, z: 2 },
    { x: 3, y: 0, z: 3 },
    { x: 2, y: 0, z: 3 },
    { x: 3, y: 7, z: 3 },
  ]);
  const repeated = read(intact);
  assert.deepEqual(repeated, first);
  assert.notStrictEqual(repeated, first);
});

test("samples small supports that all five footprint probes miss", () => {
  const patch: IAutoMovieFootprintRing = square(3, 4, 5);
  const read = preparePropSupportProbes({
    polygon: { outer: patch, holes: [] },
    height: { anchor: { x: 0, y: 5, z: 0 } },
  });
  assert.deepEqual(read(box(5, 6)), []);
  assert.deepEqual(read(box(-5, 5)), [
    { x: 3, y: 5, z: 3 },
    { x: 4, y: 5, z: 3 },
    { x: 4, y: 5, z: 4 },
    { x: 3, y: 5, z: 4 },
  ]);
});

function square(
  min: number,
  max: number,
  height: number,
): IAutoMovieFootprintRing {
  const points: IAutoMovieVector3[] = [
    { x: min, y: height, z: min },
    { x: max, y: height, z: min },
    { x: max, y: height, z: max },
    { x: min, y: height, z: max },
  ];
  return {
    points,
    plan: points.map(({ x, z }) => ({ x, y: z })),
    doubleArea: 2 * (max - min) ** 2,
  };
}

function box(min: number, max: number): IAutoMoviePropBox {
  return {
    min: { x: min, y: 10, z: min },
    max: { x: max, y: 11, z: max },
  };
}
