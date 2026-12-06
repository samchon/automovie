import type {
  IAutoMovieBuiltSpace,
  IAutoMovieSpaceShell,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { builtSpaceIsConvex } from "./builtSpaceIsConvex";
import { builtSpaceStatesVolume } from "./builtSpaceStatesVolume";
import { prepareBuiltSpaceContainment } from "./prepareBuiltSpaceContainment";
import { readBuiltSpaceVolumeBounds } from "./readBuiltSpaceVolumeBounds";
import { signedBuiltSpaceShellVolume } from "./signedBuiltSpaceShellVolume";

/** A purely logical room name with no stated volume. */
const named: IAutoMovieBuiltSpace = { id: "bay", kind: "room", parent: null, cells: [] };

void test("applies slack in each plane?s scale and snapshots its admitted offset", () => {
  const west = { normal: { x: 2, y: 0, z: 0 }, offset: 2 };
  const east = { normal: { x: -1, y: 0, z: 0 }, offset: -3 };
  const space: IAutoMovieBuiltSpace = {
    ...named, cells: [{ id: "west", planes: [west] }, { id: "east", planes: [east] }],
  };
  const prepared = prepareBuiltSpaceContainment(space);
  assert.equal(prepared({ x: 1 + 2e-10, y: 0, z: 0 }), true);
  assert.equal(prepared({ x: 1 + 6e-10, y: 0, z: 0 }), false);
  assert.equal(prepared({ x: 3, y: 0, z: 0 }), true);
  assert.equal(prepared({ x: 2, y: 0, z: 0 }), false);
  west.offset = 4;
  assert.equal(prepared({ x: 2, y: 0, z: 0 }), false);
  assert.equal(prepareBuiltSpaceContainment(space)({ x: 2, y: 0, z: 0 }), true);
});

void test("uses a tetrahedron?s handedness, faces and entire declared vertex bounds", () => {
  const shell: IAutoMovieSpaceShell = {
    vertices: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
      { x: 2, y: 0, z: 1 },
    ],
    triangles: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 9, 9, 9, 1],
  };
  const space: IAutoMovieBuiltSpace = { ...named, shell };
  const contains = prepareBuiltSpaceContainment(space);
  assert.equal(contains({ x: 0.125, y: 0.125, z: 0.125 }), true);
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0.5 }), false);
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0 }), true);
  assert.equal(signedBuiltSpaceShellVolume(shell), 1 / 6);
  assert.equal(signedBuiltSpaceShellVolume({ ...shell, triangles: [0, 1, 2, 0, 3, 1, 0, 2, 3, 1, 3, 2] }), -1 / 6);
  const bounds = readBuiltSpaceVolumeBounds(space);
  assert.deepEqual(bounds, { min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 1, z: 1 } });
  assert.notStrictEqual(bounds?.min, shell.vertices[0]);
  assert.equal(builtSpaceIsConvex(space), false);
});

void test("distinguishes declaring a cell from having a finite vertex or enclosing a point", () => {
  const upperHalf: IAutoMovieBuiltSpace = {
    ...named, cells: [{ id: "sunward", planes: [{ normal: { x: 0, y: -1, z: 0 }, offset: 0 }] }],
  };
  assert.equal(builtSpaceStatesVolume(named), false);
  assert.equal(builtSpaceStatesVolume(upperHalf), true);
  assert.equal(builtSpaceIsConvex(upperHalf), true);
  assert.equal(readBuiltSpaceVolumeBounds(upperHalf), null);
  assert.equal(prepareBuiltSpaceContainment(named)({ x: 0, y: 0, z: 0 }), false);
  assert.equal(prepareBuiltSpaceContainment(upperHalf)({ x: 0, y: 0, z: 0 }), true);
});
