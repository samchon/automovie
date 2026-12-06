import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unionSubjectBoxes } from "./unionSubjectBoxes";

const ONLY: IAutoMovieSubjectBox = { min: { x: -1, y: 0, z: 2 }, max: { x: 1, y: 3, z: 4 } };

describe("unionSubjectBoxes", (): void => {
  test("no box has no union", (): void => {
    assert.equal(unionSubjectBoxes([]), null);
  });

  test("one box returns a new box with its corners", (): void => {
    const union: IAutoMovieSubjectBox | null = unionSubjectBoxes([ONLY]);
    assert.deepEqual(union, ONLY);
    assert.notEqual(union, ONLY);
    assert.notEqual(union!.min, ONLY.min);
  });

  test("the union takes each axis' extremes and leaves its inputs unchanged", (): void => {
    assert.deepEqual(
      unionSubjectBoxes([
        ONLY,
        { min: { x: -5, y: 1, z: 3 }, max: { x: 0, y: 2, z: 3 } },
        { min: { x: 0, y: -2, z: 2 }, max: { x: 0, y: 9, z: 7 } },
      ]),
      { min: { x: -5, y: -2, z: 2 }, max: { x: 1, y: 9, z: 7 } },
    );
    assert.deepEqual(ONLY.min, { x: -1, y: 0, z: 2 });
  });

  test("a list beyond the argument-spread limit is folded", (): void => {
    const many: IAutoMovieSubjectBox[] = Array.from(
      { length: 300_000 },
      (_: unknown, index: number): IAutoMovieSubjectBox => ({
        min: { x: index, y: 0, z: 0 },
        max: { x: index + 1, y: 1, z: 1 },
      }),
    );
    assert.deepEqual(unionSubjectBoxes(many), {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 300_000, y: 1, z: 1 },
    });
  });
});
