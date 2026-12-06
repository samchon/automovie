import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieVector3,
} from "@automovie/interface";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { enumerateConvexCellVertices } from "./enumerateConvexCellVertices";

const tetrahedron: IAutoMovieConvexSpaceCell = {
  id: "cell",
  planes: [
    { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
    { normal: { x: 0, y: -2, z: 0 }, offset: 0 },
    { normal: { x: 0, y: 0, z: -3 }, offset: 0 },
    { normal: { x: 2, y: 2, z: 2 }, offset: 4 },
  ],
};

test("enumerates the four unique corners despite duplicate and degenerate planes", (): void => {
  const cell: IAutoMovieConvexSpaceCell = {
    ...tetrahedron,
    planes: [
      ...tetrahedron.planes,
      { normal: { x: -8, y: 0, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 0, z: 0 }, offset: 0 },
    ],
  };
  assertCorners(cell, [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 2 },
    { x: 0, y: 2, z: 0 },
    { x: 2, y: 0, z: 0 },
  ]);
});

test("excludes plane intersections on the discarded side of a new half-space", (): void => {
  const cell: IAutoMovieConvexSpaceCell = {
    ...tetrahedron,
    planes: [
      ...tetrahedron.planes,
      { normal: { x: -1, y: 0, z: 0 }, offset: -0.5 },
    ],
  };
  // With x = 0.5, the sloped face leaves 1.5 metres for either other axis.
  assertCorners(cell, [
    { x: 0.5, y: 0, z: 0 },
    { x: 0.5, y: 0, z: 1.5 },
    { x: 0.5, y: 1.5, z: 0 },
    { x: 2, y: 0, z: 0 },
  ]);
});

test("reports no finite corner for a pair of nonparallel half-spaces", (): void => {
  assert.deepEqual(
    enumerateConvexCellVertices({
      ...tetrahedron,
      planes: tetrahedron.planes.slice(0, 2),
    }),
    [],
  );
});

function assertCorners(
  cell: IAutoMovieConvexSpaceCell,
  expected: readonly IAutoMovieVector3[],
): void {
  const observed: IAutoMovieVector3[] = enumerateConvexCellVertices(cell);
  assert.equal(observed.length, expected.length);
  for (const point of expected)
    assert(
      observed.some((corner: IAutoMovieVector3): boolean =>
        vclose(corner, point, 1e-12),
      ),
      `missing cell corner ${JSON.stringify(point)}`,
    );
}
