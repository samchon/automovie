import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { bentPoints } from "./bentPoints";

const at = (x: number, y: number): IAutoMovieVector3 => ({ x, y, z: 0 });

test("a turn runs on the circle that touches both of its lengths", (): void => {
  const points: readonly IAutoMovieVector3[] = bentPoints([at(0, 0), at(1, 0), at(1, 1)], 0.25);
  const [first, from, ...rest] = points;
  assert.deepEqual([first, from], [at(0, 0), at(0.75, 0)]);
  assert.deepEqual(rest.at(-1), at(1, 1));
  for (const { x, y } of points.slice(1, -1))
    assert.ok(Math.abs(hypotBinary64(x - 0.75, y - 0.25) - 0.25) < 1e-15, `${x}, ${y}`);
  const { x, y } = points.at(-2)!;
  assert.ok(hypotBinary64(x - 1, y - 0.25) < 1e-15);
});

test("a corner stays where it lies on its circle or the circle is a point", (): void => {
  // The circle passes a corner bent by an angle t at r t² / 8, here 3e-18 beside a place of 1.
  // Then straight on, and back on itself.
  for (const end of [at(2, 1e-8), at(2, 0), at(0.5, 0)]) {
    const line: IAutoMovieVector3[] = [at(0, 0), at(1, 0), end];
    assert.deepEqual(bentPoints(line, 0.25), line);
  }
});
