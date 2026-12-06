import type { IAutoMovieHeightRule, IAutoMovieVector3, IAutoMovieWorldSurface } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { splitTerrainWorldSurface } from "./splitTerrainWorldSurface";

const v = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });
const RULE: IAutoMovieHeightRule = { kind: "constant", value: 2 };
const OUTER: IAutoMovieVector3[] = [v(0, 0), v(10, 0), v(10, 6), v(0, 6)];

/** A plan polygon's unsigned shoelace area. */
function area(polygon: readonly IAutoMovieWorldSurface.IPolygonItem[]): number {
  let twice: number = 0;
  polygon.forEach((point: IAutoMovieWorldSurface.IPolygonItem, index: number): void => {
    const next: IAutoMovieWorldSurface.IPolygonItem = polygon[(index + 1) % polygon.length] ?? point;
    twice += point.x * next.z - next.x * point.z;
  });
  return Math.abs(twice) / 2;
}

test("keeps a surface without holes whole, in plan, on its own height and walkability", (): void => {
  assert.deepEqual(splitTerrainWorldSurface({ id: "park/ground", kind: "floor", polygon: OUTER, height: RULE }, true), [
    {
      id: "park/ground",
      polygon: [
        { x: 0, z: 0 },
        { x: 10, z: 0 },
        { x: 10, z: 6 },
        { x: 0, z: 6 },
      ],
      height: RULE,
      walkable: true,
    },
  ]);
});

test("cuts a holed surface into convex pieces that cover the outline less the hole", (): void => {
  const pieces: IAutoMovieWorldSurface[] = splitTerrainWorldSurface(
    { id: "park/ground", kind: "floor", polygon: OUTER, holes: [[v(4, 2), v(6, 2), v(6, 4), v(4, 4)]], height: RULE },
    false,
  );
  assert.ok(pieces.length >= 2, `${pieces.length}`);
  assert.deepEqual(
    pieces.map(({ id }: IAutoMovieWorldSurface): string => id),
    pieces.map((_: IAutoMovieWorldSurface, index: number): string => (index === 0 ? "park/ground" : `park/ground/piece/${index}`)),
  );
  for (const piece of pieces) assert.deepEqual([piece.height, piece.walkable], [RULE, false]);
  const covered: number = pieces.reduce((sum: number, piece: IAutoMovieWorldSurface): number => sum + area(piece.polygon), 0);
  assert.ok(Math.abs(covered - (60 - 4)) <= 1e-9, `${covered}`);
});
