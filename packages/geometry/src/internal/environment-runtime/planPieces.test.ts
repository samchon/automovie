import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { planPieces } from "./planPieces";

/** A place of a plan that rises one metre for each metre along x. */
const at = (x: number, z: number): IAutoMovieVector3 => ({ x, y: x, z });

test("a plan that crosses itself is cut in its parts, whose new corners keep the height of the plan", (): void => {
  const told: string[] = [];
  const pieces = planPieces([at(0, 0), at(2, 2), at(2, 0), at(0, 2)], [], "yard", (reason) => told.push(reason));
  assert.equal(pieces.length, 2);
  for (const piece of pieces) {
    assert.equal(piece.length, 3);
    assert.ok(piece.some(({ x, z }) => Math.abs(x - 1) < 1e-12 && Math.abs(z - 1) < 1e-12));
    for (const { x, y } of piece) assert.ok(Math.abs(y - x) < 1e-12);
  }
  assert.equal(told.length, 1);
  assert.match(told[0]!, /^yard outer ring crosses itself between edge 0 and edge 2/u);
});

test("a convex plan stays one piece of its own corners, and one without an area has none", (): void => {
  const square: IAutoMovieVector3[] = [at(0, 0), at(2, 0), at(2, 2), at(0, 2)];
  const [piece] = planPieces(square);
  assert.deepEqual(piece, square);
  assert.throws(() => planPieces([at(0, 0), at(1, 0), at(2, 0)]), /encloses no area/);
});
