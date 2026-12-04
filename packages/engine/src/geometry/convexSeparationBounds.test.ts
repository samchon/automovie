import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("convex separation bounds conservatively certifies or refuses a separation bound along admitted axes", (): void => {
  function p(x: number, y: number, z: number): IAutoMovieVector3 {
    return { x, y, z };
  }
  function decided(label: string, low: number, exact: number): void {
    return assert(low <= exact && low > exact * (1 - 1e-12), `${label}: ${low}`);
  }
  const a: IAutoMovieVector3[] = [p(0, 0, 0), p(2, 0, 0), p(0, 2, 0)];
  const lifted: IAutoMovieVector3[] = [p(0, 0, 1), p(2, 0, 1), p(0, 2, 1)];

  decided(
    "parallel",
    AutoMovieEngineGeometry.boundConvexSeparation(a, lifted),
    1,
  );
  decided(
    "sufficient target",
    AutoMovieEngineGeometry.boundConvexSeparation(a, lifted, 0.5),
    1,
  );
  function shift(v: IAutoMovieVector3): IAutoMovieVector3 {
    return p(v.x + 16, v.y - 8, v.z + 32);
  }
  decided(
    "translated",
    AutoMovieEngineGeometry.boundConvexSeparation(
      a.map(shift),
      lifted.map(shift),
    ),
    1,
  );
  decided(
    "Float32",
    AutoMovieEngineGeometry.boundConvexSeparation(
      a,
      lifted.map((v) =>
        p(Math.fround(v.x), Math.fround(v.y), Math.fround(v.z)),
      ),
    ),
    1,
  );

  for (const s of [1e-6, 1, 1e6]) {
    const first: IAutoMovieVector3[] = [p(-5 * s, 0, 0), p(5 * s, 0, 0)];
    const second: IAutoMovieVector3[] = [p(0, -5 * s, s), p(0, 5 * s, s)];
    decided(
      `segments ${s}`,
      AutoMovieEngineGeometry.boundConvexSeparation(first, second),
      s,
    );
    decided(
      `reversed ${s}`,
      AutoMovieEngineGeometry.boundConvexSeparation(
        [...second].reverse(),
        [...first].reverse(),
      ),
      s,
    );
  }
  let work: number = 0;
  decided(
    "counted",
    AutoMovieEngineGeometry.boundConvexSeparation(
      [p(-5e-6, 0, 0), p(5e-6, 0, 0)],
      [p(0, -5e-6, 1e-6), p(0, 5e-6, 1e-6)],
      0.5e-6,
      (): void => {
        work++;
      },
    ),
    1e-6,
  );
  assert(work >= 3, "work spent");

  for (const other of [
    a,
    [p(0, 0, 0)],
    [p(0.5, 0.5, -1), p(0.5, 0.5, 1), p(2, 2, 1)],
  ])
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.boundConvexSeparation(a, other),
      0,
      "contact",
    );

  decided(
    "points",
    AutoMovieEngineGeometry.boundConvexSeparation([p(0, 0, 0)], [p(3, 4, 0)]),
    5,
  );
  decided(
    "collapsed",
    AutoMovieEngineGeometry.boundConvexSeparation(
      [p(0, 0, 0), p(0, 0, 0), p(0, 0, 0)],
      [p(1, 0, 0)],
    ),
    1,
  );
  decided(
    "coplanar apart",
    AutoMovieEngineGeometry.boundConvexSeparation(
      a,
      a.map((v) => p(v.x + 3, v.y, v.z)),
    ),
    1,
  );

  const cube: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) =>
    [-1, 1].flatMap((y: number) => [-1, 1].map((z: number) => p(x, y, z))),
  );
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.boundConvexSeparation(cube, [p(0, 0, 0)]),
    0,
    "centre",
  );
  decided(
    "face gap",
    AutoMovieEngineGeometry.boundConvexSeparation(cube, [p(0, 0, 3)]),
    2,
  );

  assert.deepStrictEqual(
    AutoMovieEngineGeometry.boundProjectionSeparation(a, lifted, p(0, 0, 0)),
    0,
    "zero direction",
  );
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.boundProjectionSeparation(a, lifted, p(1, 0, 0)),
    0,
    "wrong direction",
  );
  assert(
    AutoMovieEngineGeometry.boundConvexSeparation(a, lifted, 0) <= 1,
    "target 0",
  );
});
