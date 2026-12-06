import type { IAutoMovieSolidCycle } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleCopy } from "./solidCycleCopy";

describe("solidCycleCopy", () => {
  test("copies every owned array so edits to the copy leave the source", () => {
    const along = (v: number): number => v;
    const source: IAutoMovieSolidCycle.ICycle = {
      kind: "start",
      vertices: [3, 4],
      chart: [[0, 0], [0, 1]],
      neighbours: [{ face: 2, from: [0, 0], to: [0, 1] }],
      along,
      segments: [null, null],
    };
    const copy: IAutoMovieSolidCycle.ICycle = solidCycleCopy(source);
    assert.deepEqual(copy, source);
    copy.vertices[0] = 9;
    copy.chart[0]![0] = 9;
    copy.neighbours[0]!.from[0] = 9;
    copy.segments![0] = { exact: { count: 2, across: (): [number, number] => [0, 0] }, sense: 1 };
    assert.deepEqual(source.vertices, [3, 4]);
    assert.deepEqual(source.chart[0], [0, 0]);
    assert.deepEqual(source.neighbours[0]!.from, [0, 0]);
    assert.equal(source.segments![0], null);
    assert.equal(copy.along, along);
  });

  test("adds no optional field the source lacks", () => {
    const copy = solidCycleCopy({ kind: "hole", vertices: [], chart: [], neighbours: [] });
    assert.deepEqual(Object.keys(copy), ["kind", "vertices", "chart", "neighbours"]);
  });
});
