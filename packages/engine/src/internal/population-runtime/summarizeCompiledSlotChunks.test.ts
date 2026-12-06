import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { summarizeCompiledSlotChunks } from "./summarizeCompiledSlotChunks";

describe("summarizeCompiledSlotChunks", () => {
  test("cuts the slots into full chunks and a short last one, reading each once", () => {
    const read: number[] = [];
    const position = (slot: number): IAutoMovieVector3 => {
      read.push(slot);
      return { x: slot, y: 0, z: -slot };
    };
    const { chunks, summary } = summarizeCompiledSlotChunks(7, 3, position);
    assert.deepEqual(read, [0, 1, 2, 3, 4, 5, 6]);
    assert.deepEqual(
      chunks.map(({ index, start, count }) => [index, start, count]),
      [
        [0, 0, 3],
        [1, 3, 3],
        [2, 6, 1],
      ],
    );
    assert.deepEqual(chunks[1]!.bounds, {
      min: { x: 3, y: 0, z: -5 },
      max: { x: 5, y: 0, z: -3 },
    });
    assert.deepEqual(summary.bounds, {
      min: { x: 0, y: 0, z: -6 },
      max: { x: 6, y: 0, z: -0 },
    });
  });

  test("returns no chunk for an empty formation", () => {
    assert.deepEqual(summarizeCompiledSlotChunks(0, 4, () => ({ x: 0, y: 0, z: 0 })).chunks, []);
  });
});
