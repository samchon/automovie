import type { IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";

import { straight } from "./straight";

void test("moves the station-0 plane along w = v x u by the station", (): void => {
  const u: [number, number, number] = [0, 1, 0];
  const axis: IAutoMovieViewAxis.IAxis = straight([1, 2, 3], u, [1, 0, 0]);
  const frame: IAutoMovieLoftSectionFrame = axis.at(2);
  // v x u = [1, 0, 0] x [0, 1, 0] = [0, 0, 1], so [1, 2, 3] + 2 * [0, 0, 1] = [1, 2, 5].
  assert.deepEqual(frame, { origin: [1, 2, 5], u: [0, 1, 0], v: [1, 0, 0] });
  assert.notEqual(frame.u, u);
});

void test("reads a constant velocity w and no acceleration", (): void => {
  const jet: IAutoMovieViewAxisJet.IJet | null = straight([0, 0, 0], [1, 0, 0], [0, 0, 1]).jet!(3);
  assert.deepEqual(jet!.first.origin, [0, 1, 0]);
  assert.deepEqual(jet!.second.origin, [0, 0, 0]);
  assert.deepEqual(jet!.first.u, [0, 0, 0]);
});

void test("carries the velocity into a root coordinate", (): void => {
  const jet: IAutoMovieViewAxisJet.IJet | null = straight([0, 0, 0], [1, 0, 0], [0, 0, 1]).jet!(4, { type: "root", pole: 0, end: "bottom" });
  assert.deepEqual(jet!.first.origin, [0, 4, 0]);
});
