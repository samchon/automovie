import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkingCell } from "./IWalkingCell";
import { prepareWalkingCorridor } from "./prepareWalkingCorridor";

const HEIGHT: number = 1.75;

describe("prepareWalkingCorridor", () => {
  test("crosses an endpoint portal only when the endpoint is on the other strip", () => {
    const walk = prepareWalkingCorridor([
      cell(0, 2, 0, 2),
      cell(0, 2, 2, 4),
      cell(2, 5, 3, 6),
    ], HEIGHT);
    assert.ok(walk);

    // The merged left column meets the right column only at x = 2, z in [3, 4].
    for (const [from, to, via] of [
      [point(2, 1), point(4, 5), [point(2, 3)]],
      [point(1, 1), point(2, 5), [point(2, 4)]],
      [point(2, 5), point(4, 5), []],
      [point(1, 1), point(2, 1), []],
    ] as const)
      assert.deepEqual(walk(from, to), [from, ...via, to]);
  });

  test("follows the forced corners in either direction", () => {
    const walk = prepareWalkingCorridor([
      cell(0, 2, 0, 5),
      cell(2, 4, 3, 7),
      cell(4, 6, 0, 4),
    ], HEIGHT);
    assert.ok(walk);
    const from: IAutoMovieVector3 = point(1, 1);
    const to: IAutoMovieVector3 = point(5, 1);
    // Both portal openings have a lower edge at z = 3, above the straight path.
    const expected: IAutoMovieVector3[] = [from, point(2, 3), point(4, 3), to];
    assert.deepEqual(walk(from, to), expected);
    assert.deepEqual(walk(to, from), [...expected].reverse());
  });

  test("admits a portal whose strips touch at one point", () => {
    const walk = prepareWalkingCorridor([
      cell(0, 2, 0, 1),
      cell(2, 4, 1, 3),
    ], HEIGHT);
    assert.ok(walk);
    const from: IAutoMovieVector3 = point(1, 0.25);
    const to: IAutoMovieVector3 = point(3, 1.25);
    assert.deepEqual(walk(from, to), [from, point(2, 1), to]);
  });

  test("declines disconnected layouts that cannot form a single corridor", () => {
    for (const [reason, cells] of [
      ["gap within one column", [cell(0, 2, 0, 1), cell(0, 2, 2, 3)]],
      ["gap between the columns", [cell(0, 2, 0, 3), cell(3, 5, 0, 3)]],
      ["seam with no common z", [cell(0, 2, 0, 1), cell(2, 4, 2, 3)]],
    ] as const)
      assert.equal(prepareWalkingCorridor(cells, HEIGHT), null, reason);
  });

  test("keeps its prepared geometry and returns fresh points across reads", () => {
    const layout: IWalkingCell[] = [cell(0, 2, 0, 4), cell(2, 5, 3, 6)];
    let bounds: number = 0;
    const tracked: IWalkingCell[] = layout.map((source): IWalkingCell => ({
      get min(): IWalkingCell["min"] {
        ++bounds;
        return source.min;
      },
      get max(): IWalkingCell["max"] {
        ++bounds;
        return source.max;
      },
    }));
    const walk = prepareWalkingCorridor(tracked, HEIGHT);
    assert.ok(walk);
    const prepared: number = bounds;
    assert.ok(prepared >= layout.length);
    const from: IAutoMovieVector3 = point(2, 1);
    const to: IAutoMovieVector3 = point(4, 5);
    const expected: IAutoMovieVector3[] = [point(2, 1), point(2, 3), point(4, 5)];
    const first: IAutoMovieVector3[] = walk(from, to);
    assert.deepEqual(first, expected);
    first[0]!.x = -1;
    first[1]!.z = -1;
    first[2]!.y = -1;
    layout[1]!.min.z = 6;
    assert.deepEqual(from, expected[0]);
    assert.deepEqual(to, expected[2]);
    assert.deepEqual(walk(to, from), [...expected].reverse());
    assert.deepEqual(walk(from, to), expected);
    assert.equal(bounds, prepared);
  });
});

function cell(start: number, end: number, low: number, high: number): IWalkingCell {
  return { min: { x: start, z: low }, max: { x: end, z: high } };
}

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: HEIGHT, z };
}
