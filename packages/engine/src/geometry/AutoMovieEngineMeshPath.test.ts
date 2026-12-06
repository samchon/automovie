import { AutoMovieEngineMeshPath } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieMeshPath } from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineMeshPath locates oriented section paths and computes independent polygon normals and centres", (): void => {
  function p(x: number, y: number, z: number): AutoMovieVector3Tuple {
    return [x, y, z];
  }
  const square: AutoMovieVector3Tuple[] = [
    p(0, 0, 0),
    p(2, 0, 0),
    p(2, 2, 0),
    p(0, 2, 0),
  ];
  const triangle: AutoMovieVector3Tuple[] = [
    p(0, 0, 0),
    p(3, 0, 0),
    p(0, 3, 0),
  ];
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.newell(square),
    p(0, 0, 8),
    "square newell",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.newell([...square].reverse()),
    p(0, 0, -8),
    "reversed newell",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.newell(triangle),
    p(0, 0, 9),
    "triangle newell",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.centroid(square),
    p(1, 1, 0),
    "square centroid",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.centroid([...square].reverse()),
    p(1, 1, 0),
    "reversed centroid",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.centroid(triangle),
    p(1, 1, 0),
    "triangle centroid",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.centroid([p(0, 0, 0), p(1, 0, 0)]),
    null,
    "two points",
  );
  assert.deepStrictEqual(
    AutoMovieEngineMeshPath.centroid([p(0, 0, 0), p(1, 0, 0), p(2, 0, 0)]),
    null,
    "collinear",
  );

  const positions: number[] = [];
  for (let c: number = 0; c < 8; c++)
    positions.push(
      (c & 1) * 10 - 5,
      ((c >> 1) & 1) * 10 - 5,
      ((c >> 2) & 1) * 10 - 5,
    );
  const indices: number[] = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0,
    4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5,
  ];
  const sections: IAutoMovieMeshPath.ISection[] =
    AutoMovieEngineMeshPath.cut({ positions, indices }, [
      { station: 0, origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] },
    ]);
  assert.deepStrictEqual(sections.length, 1, "sections");
  const section: IAutoMovieMeshPath.ISection = sections[0]!;
  assert.deepStrictEqual(section.pieces, 1, "pieces");
  assert.deepStrictEqual(section.loop?.length, 8, "loop points");
  assert.deepStrictEqual(section.area, 100, "area");
  assert.deepStrictEqual(section.centroid, p(0, 0, 0), "centroid");
  assert.deepStrictEqual(section.normal, p(0, 0, -1), "normal");
  assert.deepStrictEqual(section.reading?.extents, [5, -5, 5, -5], "extents");
  assert(nclose(section.reach!, 5 * Math.SQRT2, 1e-12), "reach");
  assert.deepStrictEqual(section.flags, [], "flags");
  assert.deepStrictEqual(section.checks, [], "checks");
});
