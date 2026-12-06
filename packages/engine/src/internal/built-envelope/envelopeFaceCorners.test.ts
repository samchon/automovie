import type { IAutoMovieBuiltEnvelopeCorner, IAutoMovieBuiltEnvelopeFace, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { envelopeFaceCorners } from "./envelopeFaceCorners";

const face = (
  boundary: string,
  normal: IAutoMovieVector3,
  vertices: IAutoMovieVector3[],
  overrides: Partial<IAutoMovieBuiltEnvelopeFace> = {},
): IAutoMovieBuiltEnvelopeFace => ({
  boundary,
  building: "house",
  space: "hall",
  kind: "wall",
  aspect: "facade",
  normal,
  centroid: {
    x: vertices.reduce((sum: number, point: IAutoMovieVector3): number => sum + point.x, 0) / vertices.length,
    y: vertices.reduce((sum: number, point: IAutoMovieVector3): number => sum + point.y, 0) / vertices.length,
    z: vertices.reduce((sum: number, point: IAutoMovieVector3): number => sum + point.z, 0) / vertices.length,
  },
  vertices,
  thickness: 0.2,
  ...overrides,
});
// The east wall x = 4 and the north wall z = 6 of a 4 x 3 x 6 hall.
const EAST: IAutoMovieBuiltEnvelopeFace = face("east", { x: 1, y: 0, z: 0 }, [
  { x: 4, y: 0, z: 0 },
  { x: 4, y: 0, z: 6 },
  { x: 4, y: 3, z: 6 },
  { x: 4, y: 3, z: 0 },
]);
const NORTH: IAutoMovieBuiltEnvelopeFace = face("north", { x: 0, y: 0, z: 1 }, [
  { x: 0, y: 0, z: 6 },
  { x: 4, y: 0, z: 6 },
  { x: 4, y: 3, z: 6 },
  { x: 0, y: 3, z: 6 },
]);

void test("places an exterior corner at the shared edge's midpoint, named in code-unit order", (): void => {
  const corners: IAutoMovieBuiltEnvelopeCorner[] = envelopeFaceCorners([NORTH, EAST]);
  assert.deepEqual(
    corners.map(({ id, building, facades, kind }) => [id, building, facades, kind]),
    [["east+north", "house", ["east", "north"], "exterior"]],
  );
  assert.ok(vclose(corners[0]!.position, { x: 4, y: 1.5, z: 6 }));
  assert.ok(vclose(corners[0]!.normal, { x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }));
});

void test("reads a corner whose second face lies ahead of the first as reentrant", (): void => {
  const wing: IAutoMovieBuiltEnvelopeFace = face("north", { x: 0, y: 0, z: -1 }, [
    { x: 4, y: 0, z: 6 },
    { x: 8, y: 0, z: 6 },
    { x: 8, y: 3, z: 6 },
    { x: 4, y: 3, z: 6 },
  ]);
  assert.deepEqual(
    envelopeFaceCorners([EAST, wing]).map(({ kind }): string => kind),
    ["reentrant"],
  );
});

void test("skips non-facades, other buildings, parallel faces and faces that never meet", (): void => {
  assert.deepEqual(envelopeFaceCorners([EAST, { ...NORTH, aspect: "roof" }]), []);
  assert.deepEqual(envelopeFaceCorners([EAST, { ...NORTH, building: "shed" }]), []);
  assert.deepEqual(envelopeFaceCorners([EAST, face("west", { x: -1, y: 0, z: 0 }, EAST.vertices.map((point) => ({ ...point, x: 0 })))]), []);
  const far: IAutoMovieBuiltEnvelopeFace = face(
    "north",
    NORTH.normal,
    NORTH.vertices.map((point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point, z: 9 })),
  );
  assert.deepEqual(envelopeFaceCorners([EAST, far]), []);
});
