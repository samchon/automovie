import type { IAutoMovieSpaceShell } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSpaceShellContainsPoint } from "./prepareSpaceShellContainsPoint";

const SHELL: IAutoMovieSpaceShell = {
  vertices: [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ],
  triangles: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3, 9, 9, 9],
};

void test("admits interior and surface points of a closed shell", (): void => {
  const contains = prepareSpaceShellContainsPoint(SHELL);
  assert.equal(contains({ x: 0.125, y: 0.125, z: 0.125 }), true);
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0 }), true);
  assert.equal(contains({ x: 0.5, y: 0.5, z: 0.5 }), false);
});

void test("admits nothing when no complete triangle survives", (): void => {
  const contains = prepareSpaceShellContainsPoint({ ...SHELL, triangles: [9, 9, 9, 0, 1] });
  assert.equal(contains({ x: 0, y: 0, z: 0 }), false);
});
