import type { IAutoMovieGeometryError, IAutoMovieHeightRule, IAutoMovieRigSolidGround, IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkSurfaceLine } from "../surface-line/checkSurfaceLine";
import { prepareSurfaceLine } from "../surface-line/prepareSurfaceLine";
import { checkSurfaceGap } from "./checkSurfaceGap";
import { prepareSurfaceGap } from "./prepareSurfaceGap";

const STILL = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** A tetrahedron of 1 m whose four faces look outward. */
const mesh = (change: Partial<IAutoMovieRigSolidMesh> = {}): IAutoMovieRigSolidMesh => ({
  kind: "mesh", id: "solid", material: "wood", transform: STILL, closed: true,
  positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1), indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3),
  ...change,
});
/** A ground over a square from 0 to 4 m. */
const ground = (rule: IAutoMovieHeightRule): IAutoMovieRigSolidGround => ({
  kind: "terrain", id: "ground", material: "soil",
  ground: {
    kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, holes: [],
    boundary: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }],
  },
});
/** A graded ground over a square from 0 to `size` metres. It has no height beyond its extent, as a grid of heights has. */
const graded = (size: number): IAutoMovieHeightRule => ({
  kind: "graded", extent: { x: 0, z: 0, width: size, depth: size }, tolerance: 0.05, beds: [],
  relief: { kind: "noise", seed: "0123456789abcdef", originX: 0, originZ: 0, mean: 1, amplitude: 0.2, wavelength: 4, octaves: 1, roughness: 0.5 },
});

const MESHES: readonly (readonly [name: string, solid: IAutoMovieRigSolidMesh, paths: readonly string[]])[] = [
  ["a closed mesh", mesh(), []],
  ["an open mesh that states a volume", mesh({ indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2) }), ["$input.closed"]],
  ["a triangle that names a corner beyond the last one", mesh({ closed: false, indices: Uint32Array.of(0, 2, 1, 0, 1, 9) }), ["$input.indices"]],
  ["a triangle without an area", mesh({ closed: false, indices: Uint32Array.of(0, 1, 1) }), ["$input"]],
  ["no triangle at all", mesh({ indices: new Uint32Array(0) }), ["$input"]],
];
const GROUNDS: readonly (readonly [name: string, solid: IAutoMovieRigSolidGround, paths: readonly string[]])[] = [
  ["a level ground", ground({ kind: "constant", value: 1 }), []],
  ["a graded ground over the whole boundary", ground(graded(4)), []],
  ["a graded ground over a quarter of the boundary", ground(graded(2)), ["$input.ground.boundary"]],
];

test.each([...MESHES, ...GROUNDS])("%s is told as it is when its gaps are prepared", (_name, solid, paths): void => {
  const errors: readonly IAutoMovieGeometryError[] = checkSurfaceGap(solid);
  assert.deepEqual(errors.map(({ path }) => path), paths);
  const prepared = prepareSurfaceGap(solid);
  assert.deepEqual(errors, prepared.success ? [] : prepared.errors);
});

test.each(MESHES)("%s is told as it is when its lines are prepared", (_name, solid, paths): void => {
  const errors: readonly IAutoMovieGeometryError[] = checkSurfaceLine(solid);
  assert.deepEqual(errors.map(({ path }) => path), paths);
  const prepared = prepareSurfaceLine(solid);
  assert.deepEqual(errors, prepared.success ? [] : prepared.errors);
});

test("a hull whose points span no volume has no face for a line", (): void => {
  const hull = (z: number) => ({
    kind: "hull" as const, id: "hull", material: "wood", transform: STILL,
    points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z }],
  });
  assert.deepEqual(checkSurfaceLine(hull(1)), []);
  assert.deepEqual(checkSurfaceLine(hull(0)).map(({ path, value }) => [path, value]), [["$input", "hull"]]);
});
