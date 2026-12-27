import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { divideLoftColumns } from "./divideLoftColumns";

test("a round loop is halved until its chords keep the deviation, and no phase is read twice", () => {
  const read: number[] = [];
  const columns: number[] = divideLoftColumns({
    knots: [0, 0.25, 0.5, 0.75],
    passes: (phase): readonly IAutoMovieVector2[] => {
      read.push(phase);
      const turn: number = 2 * Math.PI * phase;
      return [{ x: 0.1 * cosBinary64(turn), y: 0.1 * sinBinary64(turn) }];
    },
  }, [0], 1e-3);
  // A chord over 22.5 degrees leaves a circle of 100 mm by 1.92 mm, one over half of that by 0.48 mm.
  assert.deepEqual(columns, Array.from({ length: 32 }, (_, k) => k / 32));
  assert.equal(new Set(read).size, read.length);
});
