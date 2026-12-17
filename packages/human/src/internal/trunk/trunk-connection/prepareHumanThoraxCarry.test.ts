import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieHumanPathRuns } from "../../../generation/body/surface/AutoMovieHumanPathRuns";
import { prepareHumanThoraxCarry } from "./prepareHumanThoraxCarry";

test("each edited child follows its own section under simultaneous trunk growth and frame rotation", (): void => {
  // In the reference frame the first local axis points up, and in the
  // placed frame the third local axis points down. The thorax stands
  // 100 mm above the reference floor. Its station stretches by 20 mm
  // while the whole figure rises another 7 mm.
  const reference: IAutoMovieHumanSegmentFrame = {
    origin: [10, 110, 0],
    axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
  };
  const placed: IAutoMovieHumanSegmentFrame = {
    origin: [10, 137, 0],
    axes: [[0, 0, -1], [1, 0, 0], [0, -1, 0]],
  };
  let reads: number = 0;
  const map: AutoMovieHumanPathRuns.IMap = Object.assign(
    (s: number): number => {
      ++reads;
      return 1.2 * s + 7;
    },
    { jet: (s: number): [number, number, number] => [1.2 * s + 7, 1.2, 0] },
  );
  const carry: ReturnType<typeof prepareHumanThoraxCarry> = prepareHumanThoraxCarry(
    reference, [0, 10, 0], [0, 1, 0], placed, [0, 1, 0],
    { shift: 7, trunk: 20, neck: 0, head: 0 }, map,
  );
  assert.equal(reads, 0);
  for (const x of [-32, -30, -28, -30]) {
    const local: AutoMovieVector3Tuple = [x, 15, -11];
    const point: AutoMovieVector3Tuple = carry(local);
    // The excess stretch below the translated thorax is 20% of the
    // vertical separation. It appears on the placed downward axis.
    assert.ok(nclose(point[2], -11 - x / 5, 1e-12));
    assert.equal(point[0], x);
    assert.equal(point[1], 15);
    assert.deepEqual(local, [x, 15, -11]);
  }
  const rigid: AutoMovieVector3Tuple = [0, 4, 7];
  assert.equal(carry(rigid), rigid);
  assert.equal(reads, 5);
  assert.throws(() => carry([NaN, 0, 0]), /Non-finite/);
});
