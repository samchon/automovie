import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../../../test/src/support/unit";
import type { IRange } from "./IRange";
import { prepare } from "./prepare";

test("retains two to four link lengths of neutral reach at large scales", (): void => {
  const points: IAutoMovieVector3[] = [
    9e306, 4e306, -1e306, -6e306, -1.1e307,
  ].map((y: number): IAutoMovieVector3 => ({ x: 0, y, z: 0 }));
  const range: IRange = prepare(points, true).range(0);

  // The straight lower three links meet a single upper link, so the
  // triangle spans their difference to their sum.
  assert.ok(nclose(range.minimum / 1e307, 1, 1e-15));
  assert.ok(nclose(range.maximum / 1e307, 2, 1e-15));
});

test("retains positive representable neutral reach at subnormal scales", (): void => {
  const points: IAutoMovieVector3[] = [4, 3, 2, 1, 0].map(
    (index: number): IAutoMovieVector3 => ({
      x: 0,
      y: index * Number.MIN_VALUE,
      z: 0,
    }),
  );
  const range: IRange = prepare(points, true).range(0);

  assert.equal(range.minimum, 2 * Number.MIN_VALUE);
  assert.equal(range.maximum, 4 * Number.MIN_VALUE);
});
