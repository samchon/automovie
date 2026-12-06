import type { IAutoMovieLoftSectionFrame, IAutoMovieResult, IAutoMovieViewAxis } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { jointed } from "./jointed";

void test("starts the chart axis at up made square to the first segment", (): void => {
  const result: IAutoMovieResult<IAutoMovieViewAxis.IAxis> = jointed(
    [
      [0, 0, 0],
      [0, 5, 0],
    ],
    [],
    [0, 1, 2],
  );
  assert.ok(result.success);
  const frame: IAutoMovieLoftSectionFrame = result.value.at(2);
  assert.deepEqual(frame.origin, [0, 2, 0]);
  assert.deepEqual(frame.u, [0, 0, 1]);
  assert.deepEqual(frame.v, [-1, 0, 0]);
});

void test("refuses a zero up and an up along the first segment", (): void => {
  const centres: [number, number, number][] = [
    [0, 0, 0],
    [0, 5, 0],
  ];
  assert.deepEqual(jointed(centres, [], [0, 0, 0]), { success: false, reason: "up is not a nonzero direction" });
  const along: IAutoMovieResult<IAutoMovieViewAxis.IAxis> = jointed(centres, [], [0, 3, 0]);
  if (along.success) assert.fail("an up along the first segment is admitted");
  assert.match(along.reason, /up relative normal projection 0 must exceed 1e-9/);
});

void test("returns the path's diagnostic", (): void => {
  assert.deepEqual(jointed([[0, 0, 0]], [], [0, 0, 1]), { success: false, reason: "1 centres, at least two needed" });
});
